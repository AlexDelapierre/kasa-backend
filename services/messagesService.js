/** List the conversations of a user, most recent first */
async function listConversations(db, userId) {
  const rows = await db.allAsync(`
    SELECT m.*, p.title AS property_title, u.id AS peer_id, u.name AS peer_name, u.picture AS peer_picture
    FROM messages m
    JOIN properties p ON p.id = m.property_id
    JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.recipient_id ELSE m.sender_id END
    WHERE m.sender_id = ? OR m.recipient_id = ?
    ORDER BY m.id DESC
  `, [userId, userId, userId]);

  // The first row of each conversation is its last message
  const conversations = new Map();
  for (const row of rows) {
    const key = `${row.property_id}-${row.peer_id}`;
    if (!conversations.has(key)) {
      conversations.set(key, {
        property_id: row.property_id,
        property_title: row.property_title,
        peer: { id: row.peer_id, name: row.peer_name, picture: row.peer_picture },
        last_message: row.content,
        last_message_at: row.created_at,
        unread: 0,
      });
    }
    if (row.recipient_id === userId && !row.read_at) conversations.get(key).unread += 1;
  }
  return [...conversations.values()];
}

/** List the messages of a conversation and mark the received ones as read */
async function listMessages(db, userId, propertyId, peerId) {
  const messages = await db.allAsync(`
    SELECT id, sender_id, content, created_at
    FROM messages
    WHERE property_id = ?
      AND ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?))
    ORDER BY id
  `, [propertyId, userId, peerId, peerId, userId]);

  await db.runAsync(
    'UPDATE messages SET read_at = ? WHERE property_id = ? AND sender_id = ? AND recipient_id = ? AND read_at IS NULL',
    [new Date().toISOString(), propertyId, peerId, userId]
  );
  return messages;
}

/** Send a message between the host of a property and another user */
async function sendMessage(db, userId, propertyId, peerId, { content }) {
  const text = String(content || '').trim();
  if (!text) { const err = new Error('content is required'); err.status = 400; throw err; }
  if (text.length > 2000) { const err = new Error('content must be at most 2000 characters'); err.status = 400; throw err; }
  if (peerId === userId) { const err = new Error('You cannot message yourself'); err.status = 400; throw err; }

  const property = await db.getAsync('SELECT id, host_id FROM properties WHERE id = ?', [propertyId]);
  if (!property) { const err = new Error('Property not found'); err.status = 404; throw err; }
  const peer = await db.getAsync('SELECT id FROM users WHERE id = ?', [peerId]);
  if (!peer) { const err = new Error('User not found'); err.status = 404; throw err; }
  if (property.host_id !== userId && property.host_id !== peer.id) {
    const err = new Error('One of the two users must be the host of the property'); err.status = 403; throw err;
  }

  const createdAt = new Date().toISOString();
  const r = await db.runAsync(
    'INSERT INTO messages(property_id, sender_id, recipient_id, content, created_at) VALUES (?,?,?,?,?)',
    [propertyId, userId, peer.id, text, createdAt]
  );
  return { id: r.lastID, sender_id: userId, content: text, created_at: createdAt };
}

module.exports = { listConversations, listMessages, sendMessage };
