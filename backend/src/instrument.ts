import * as Sentry from '@sentry/nestjs';
import 'dotenv/config'; // so that .env can be used in here. because we used configModule

// Crashes only: no request tracing or profiling, and no emails or IP addresses.
if(process.env.SOFTWARE_ENV === 'production') {
    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        sendDefaultPii: false,
    });
}
