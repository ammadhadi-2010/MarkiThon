(function bootCloud() {
    const host = String((typeof location !== 'undefined' && location.hostname) || '');
    const live = host === 'markithon.com' || host === 'www.markithon.com';
    window.MARKITHON_CLOUD = {
        FRONTEND_URL: 'https://markithon.com',
        API_URL: live ? 'https://api.markithon.com' : '',
        GOOGLE_CLIENT_ID: ''
    };
}());
