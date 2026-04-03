// Set test environment variables before any tests run
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.JWT_EXPIRES_IN = '1d';
process.env.UPLOAD_PATH = './uploads';
