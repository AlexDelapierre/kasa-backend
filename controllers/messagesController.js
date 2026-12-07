const { listConversations, listMessages, sendMessage } = require('../services/messagesService');

function statusFromError(e) {
  if (e && e.status) return e.status;
  return 500;
}

async function listUserConversations(req, res) {
  const db = req.app.locals.db;
  try {
    const conversations = await listConversations(db, req.user.id);
    res.json(conversations);
  } catch (e) {
    res.status(statusFromError(e)).json({ error: e.message });
  }
}

async function listConversationMessages(req, res) {
  const db = req.app.locals.db;
  try {
    const messages = await listMessages(db, req.user.id, req.params.propertyId, Number(req.params.userId));
    res.json(messages);
  } catch (e) {
    res.status(statusFromError(e)).json({ error: e.message });
  }
}

async function send(req, res) {
  const db = req.app.locals.db;
  try {
    const message = await sendMessage(db, req.user.id, req.params.propertyId, Number(req.params.userId), req.body || {});
    res.status(201).json(message);
  } catch (e) {
    res.status(statusFromError(e)).json({ error: e.message });
  }
}

module.exports = { listUserConversations, listConversationMessages, send };
