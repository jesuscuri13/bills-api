module.exports = {
  v4: () => 'mock-uuid-' + Math.random().toString(36).substr(2, 9),
};
