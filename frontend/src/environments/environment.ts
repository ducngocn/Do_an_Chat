const wsHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

export const environment = {
  production: false,
  apiUrl: '/api',
  wsUrl: `http://${wsHost}:8080/ws`
};
