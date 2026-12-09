import { useEffect, useState } from 'react';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import { useAppData } from '../context/AppDataContext';
import { getWeekdayLabel, ORDERED_WEEKDAYS } from '../utils/dates';
import { validateSettings } from '../utils/validation';

export default function SettingsPage() {
  const { settings, updateSettings, loadSampleData, clearAllData } = useAppData();

  const [studentName, setStudentName] = useState(settings.studentName || '');
  const [hoursByWeekday, setHoursByWeekday] = useState(settings.hoursByWeekday);
  const [errors, setErrors] = useState({});
  const [savedBanner, setSavedBanner] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setStudentName(settings.studentName || '');
    setHoursByWeekday(settings.hoursByWeekday);
  }, [settings]);

  function handleHoursChange(dayKey, value) {
    setHoursByWeekday((prev) => ({
      ...prev,
      [dayKey]: value === '' ? 0 : Number(value),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const result = validateSettings({ studentName, hoursByWeekday });
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    const ok = updateSettings({
      studentName: studentName.trim(),
      hoursByWeekday,
    });
    if (ok) {
      setSavedBanner('Settings saved successfully.');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Personalize your profile, daily study capacity, and sample data
          </p>
        </div>
      </div>

      {savedBanner && (
        <div className="alert-banner">
          <span>{savedBanner}</span>
          <Button variant="ghost" size="sm" onClick={() => setSavedBanner('')}>
            Dismiss
          </Button>
        </div>
      )}

      <div className="grid-2">
        <form className="card form-stack" onSubmit={handleSubmit} noValidate>
          <h2 className="card-title">Student Profile &amp; Study Hours</h2>

          <div className="field">
            <label className="field-label" htmlFor="settings-name">
              Your Name
            </label>
            <input
              id="settings-name"
              className="input"
              type="text"
              placeholder="e.g. Aarav"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
            />
            {errors.studentName && (
              <span className="field-error">{errors.studentName}</span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Target Study Hours by Weekday</span>
            <div className="form-row form-row-2">
              {ORDERED_WEEKDAYS.map((dayKey) => (
                <div key={dayKey} className="field">
                  <label className="field-label" htmlFor={`hours-${dayKey}`}>
                    {getWeekdayLabel(dayKey)}
                  </label>
                  <input
                    id={`hours-${dayKey}`}
                    className="input"
                    type="number"
                    min={0}
                    max={16}
                    step={0.5}
                    value={hoursByWeekday[dayKey] ?? 0}
                    onChange={(e) => handleHoursChange(dayKey, e.target.value)}
                  />
                </div>
              ))}
            </div>
            {errors.hoursByWeekday && (
              <span className="field-error">{errors.hoursByWeekday}</span>
            )}
          </div>

          <div className="form-actions">
            <Button type="submit">Save Settings</Button>
          </div>
        </form>

        <div className="card form-stack" style={{ alignSelf: 'start' }}>
          <h2 className="card-title">Data Management</h2>
          <p className="page-subtitle">
            Your data is currently stored locally in this browser. Load sample
            B.Tech CSE data to test the planner, or clear everything to start
            fresh.
          </p>

          <div className="header-actions">
            <Button
              variant="secondary"
              onClick={() => {
                loadSampleData();
                setSavedBanner('Sample B.Tech CSE data loaded.');
              }}
            >
              Load Sample Data
            </Button>
            <Button
              variant="danger"
              onClick={() => setConfirmResetOpen(true)}
            >
              Clear All Data
            </Button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={confirmResetOpen}
        title="Clear All Study Data?"
        onClose={() => setConfirmResetOpen(false)}
      >
        <div className="form-stack">
          <p>
            This will permanently delete all subjects, topics, tasks, and
            settings saved in this browser.
          </p>
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => setConfirmResetOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clearAllData();
                setConfirmResetOpen(false);
                setSavedBanner('All study data has been cleared.');
              }}
            >
              Clear Everything
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
