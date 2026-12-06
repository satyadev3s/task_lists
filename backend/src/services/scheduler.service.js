import cron from 'node-cron';
import { User } from '../models/User.model.js';
import { Notification } from '../models/Notification.model.js';
import { syncDueTaskReminders } from './notification.service.js';

let scheduledJob = null;

export async function runReminderSweep() {
  await Notification.deleteMany({ expiresAt: { $lte: new Date() } });
  const users = await User.find({ accountStatus: 'active' }).select('_id');
  for (const user of users) {
    await syncDueTaskReminders(user._id);
  }
}

export function startNotificationScheduler() {
  if (scheduledJob || process.env.NODE_ENV === 'test') return;

  // Run every hour at minute 0
  scheduledJob = cron.schedule('0 * * * *', () => {
    runReminderSweep().catch((err) => {
      console.error('Notification scheduler error:', err.message);
    });
  });
}

export function stopNotificationScheduler() {
  if (scheduledJob) {
    scheduledJob.stop();
    scheduledJob = null;
  }
}
