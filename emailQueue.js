// emailQueue.js
const Queue = require('bull');
require('dotenv').config();

const emailQueue = new Queue('emailQueue', {
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
  },
});

emailQueue.on('waiting', (jobId) => {
  console.log(`⏳ Job ${jobId} is waiting...`);
});

emailQueue.on('active', (job) => {
  console.log(`🏃 Job ${job.id} started...`);
});

emailQueue.on('completed', (job, result) => {
  console.log(`✅ Job ${job.id} completed`, result);
});

emailQueue.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err.message);
});

module.exports = emailQueue;
