import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTasks } from '../../hooks/useTasks';
import { userService } from '../../services/userService';
import Avatar from '../../components/common/Avatar';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { MEMBER_ROLES } from '../../utils/constants';

export default function SettingsPage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { addToast } = useTasks();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || MEMBER_ROLES[0],
    bio: user?.bio || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [preferences, setPreferences] = useState({
    emailAlerts: true,
    weeklyDigest: true,
    dueDateReminders: true,
  });

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    const next = {};
    if (!profileForm.name.trim()) next.name = 'Full name is required.';
    if (!profileForm.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    setProfileErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        role: profileForm.role,
        bio: profileForm.bio.trim(),
      });
      addToast('Profile updated successfully.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (event) => {
    event.preventDefault();
    const next = {};
    if (!passwordForm.currentPassword) {
      next.currentPassword = 'Enter your current password.';
    }
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      next.newPassword = 'New password must be at least 6 characters.';
    }
    if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      addToast('Password changed successfully.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const togglePreference = (key) => {
    setPreferences((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      addToast('Account preference saved.', 'success');
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await userService.deleteAccount();
      await logout();
      navigate('/register', { replace: true });
    } catch (err) {
      addToast(err.message || 'Could not delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile, security credentials, and workspace preferences.
        </p>
      </div>

      {/* Profile section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <Avatar
            name={profileForm.name || user?.name}
            color={user?.avatarColor || '#DBEAFE'}
            ink={user?.avatarInk || '#1E40AF'}
            size="xl"
          />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Profile details
            </h2>
            <p className="text-sm text-slate-500">
              Your name and role are visible to team members across tasks and
              projects.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="mt-5 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-sm font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, name: e.target.value })
                }
                className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  profileErrors.name
                    ? 'border-red-400 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                }`}
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-red-600">
                  {profileErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="settings-email"
                type="email"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, email: e.target.value })
                }
                className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  profileErrors.email
                    ? 'border-red-400 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                }`}
              />
              {profileErrors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {profileErrors.email}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-role"
              className="block text-sm font-medium text-slate-700"
            >
              Workspace role
            </label>
            <select
              id="settings-role"
              value={profileForm.role}
              onChange={(e) =>
                setProfileForm({ ...profileForm, role: e.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 sm:max-w-xs"
            >
              {MEMBER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-bio"
              className="block text-sm font-medium text-slate-700"
            >
              Bio
            </label>
            <textarea
              id="settings-bio"
              rows={2}
              value={profileForm.bio}
              onChange={(e) =>
                setProfileForm({ ...profileForm, bio: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="h-9 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Change password
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Keep your account secure with a strong password.
        </p>

        <form
          onSubmit={handlePasswordSave}
          className="mt-5 space-y-4"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="current-password"
                className="block text-sm font-medium text-slate-700"
              >
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    currentPassword: e.target.value,
                  })
                }
                className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  passwordErrors.currentPassword
                    ? 'border-red-400 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                }`}
              />
              {passwordErrors.currentPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passwordErrors.currentPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-slate-700"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    newPassword: e.target.value,
                  })
                }
                className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  passwordErrors.newPassword
                    ? 'border-red-400 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                }`}
              />
              {passwordErrors.newPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passwordErrors.newPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-sm font-medium text-slate-700"
              >
                Confirm password
              </label>
              <input
                id="confirm-new-password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    confirmPassword: e.target.value,
                  })
                }
                className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  passwordErrors.confirmPassword
                    ? 'border-red-400 focus:ring-red-500/15'
                    : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                }`}
              />
              {passwordErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passwordErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPassword}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </form>
      </section>

      {/* Account Preferences */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Account settings
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Configure how TaskFlow delivers workspace alerts and summaries.
        </p>

        <div className="mt-5 divide-y divide-slate-100">
          {[
            {
              key: 'emailAlerts',
              title: 'Task assignment emails',
              description:
                'Receive an email notification when a task is assigned to you.',
            },
            {
              key: 'dueDateReminders',
              title: 'Upcoming deadline reminders',
              description:
                'Notify 24 hours before a scheduled due date arrives.',
            },
            {
              key: 'weeklyDigest',
              title: 'Weekly sprint summary',
              description:
                'Deliver a Monday morning summary of project completion metrics.',
            },
          ].map((item) => {
            const enabled = preferences[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500">{item.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePreference(item.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Session / Logout */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Session & sign out
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Sign out of TaskFlow on this browser session.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
          <button
            type="button"
            onClick={() => setDeleteAccountOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </button>
        </div>
      </section>

      <ConfirmDialog
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
        title="Sign out of TaskFlow"
        description="You will be returned to the sign-in page. Your workspace data remains saved."
        confirmLabel="Log out"
      />

      <ConfirmDialog
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        onConfirm={handleDeleteAccount}
        loading={deletingAccount}
        title="Delete your account"
        description="This permanently deletes your account, all your tasks, and all notifications. This action cannot be undone."
        confirmLabel="Delete account"
      />
    </div>
  );
}
