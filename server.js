// server.js
const express = require('express');
const { createBullBoard } = require('@bull-board/api');
const { BullAdapter } = require('@bull-board/api/bullAdapter');
const { ExpressAdapter } = require('@bull-board/express');
const emailQueue = require('./emailQueue');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// 🔍 Global request logger – you MUST see this for any request
app.use((req, res, next) => {
  console.log(`➡️  ${req.method} ${req.url}`);
  next();
});

// Bull Board setup
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullAdapter(emailQueue)],
  serverAdapter: serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Email Queue Service running' });
});

// ⬇️ UPDATED: Enqueue 10 emails, 3 seconds apart
app.post('/send-email', async (req, res) => {
  try {
    console.log("34 => Received /send-email request");
    const { to, subject, text, html } = req.body;

    if (!to || !subject || (!text && !html)) {
      console.log("38 => Bad request body:", req.body);
      return res.status(400).json({
        success: false,
        message: 'Fields "to", "subject", and one of "text"/"html" are required.',
      });
    }

    console.log("42 => Valid payload, enqueueing 10 jobs...");

    const jobIds = [];

    // enqueue 10 jobs, each 3s after the previous one
    for (let i = 0; i < 25; i++) {
      const delay = i * 3000; // i * 3000 ms = 3s apart

      console.log(`46 => Adding job #${i + 1} with delay ${delay} ms`);

      const job = await emailQueue.add(
        {
          to,
          subject,
          text,
          html,
          index: i + 1,
        },
        {
          attempts: 3,
          backoff: 5000,
          removeOnComplete: true,
          removeOnFail: false,
          delay, // 👈 this spaces them out
        }
      );

      jobIds.push(job.id);
    }

    console.log("59 => All jobs queued:", jobIds);

    return res.status(202).json({
      success: true,
      message: '10 email jobs queued successfully (3s apart)',
      jobIds,
    });
  } catch (err) {
    console.error('Error enqueueing email job:', err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// Get job status (optional helper)
app.get('/job/:id', async (req, res) => {
  try {
    const job = await emailQueue.getJob(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const state = await job.getState();
    const progress = job._progress;

    res.json({
      success: true,
      state,
      progress,
      data: job.data,
      failedReason: job.failedReason,
    });
  } catch (err) {
    console.error('Error getting job status:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

app.get('/queue-stats', async (req, res) => {
  try {
    const counts = await emailQueue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
      'delayed',
      'paused'
    );

    res.json({
      success: true,
      queue: 'emailQueue',
      counts: {
        waiting: counts.waiting || 0,
        active: counts.active || 0,
        completed: counts.completed || 0,
        failed: counts.failed || 0,
        delayed: counts.delayed || 0,
        paused: counts.paused || 0,
      },
    });
  } catch (err) {
    console.error('Error getting queue stats:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to get queue stats',
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API server listeninggg on http://localhost:${PORT}`);
});
