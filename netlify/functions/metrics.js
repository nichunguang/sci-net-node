exports.handler = async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'text/plain' },
  body: [
    '# HELP sci_net_node_up Node is up',
    '# TYPE sci_net_node_up gauge',
    'sci_net_node_up 1',
  ].join('\n'),
});