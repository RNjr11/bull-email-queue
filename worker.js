const emailQueue = require('./emailQueue');
const { sendEmail } = require('./emailSender');
require('dotenv').config();

console.log('🚀 Email worker started, waiting for jobs...');

emailQueue.process(1, async (job) => {
  const { to, subject, text, html, index } = job.data;

  console.log(
    `📨 Processing job ${job.id} (#${index || "?"}) to: ${to}, attempt ${job.attemptsMade + 1
    }`
  );

  await sendEmail({ to, subject, text, html });

  return { deliveredTo: to, index };
});
