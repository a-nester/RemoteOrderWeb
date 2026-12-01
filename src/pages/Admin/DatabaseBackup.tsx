import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Database, Download, Trash2, Plus, RefreshCw, HardDrive, Clock, ShieldAlert, AlertTriangle, Send, Save, Eye, EyeOff, CheckCircle2, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { BackupService, type BackupFile } from '../../services/backup.service';

export default function DatabaseBackup() {
  const { t } = useTranslation();
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Telegram settings state
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [telegramLoading, setTelegramLoading] = useState(true);
  const [telegramSaving, setTelegramSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [showTelegramGuide, setShowTelegramGuide] = useState(false);
  const [telegramMessage, setTelegramMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadBackups();
    loadTelegramSettings();
  }, []);

  const loadTelegramSettings = async () => {
    setTelegramLoading(true);
    try {
      const settings = await BackupService.getTelegramSettings();
      setTelegramBotToken(settings?.telegramBotToken || '');
      setTelegramChatId(settings?.telegramChatId || '');
      setTelegramConfigured(Boolean(settings?.configured));
    } catch (err) {
      console.error('Failed to load Telegram backup settings:', err);
    } finally {
      setTelegramLoading(false);
    }
  };

  const handleSaveTelegramSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setTelegramSaving(true);
    setTelegramMessage(null);
    try {
      const saved = await BackupService.saveTelegramSettings(telegramBotToken, telegramChatId);
      setTelegramBotToken(saved?.telegramBotToken || '');
      setTelegramChatId(saved?.telegramChatId || '');
      setTelegramConfigured(Boolean(saved?.configured));
      setTelegramMessage({
        type: 'success',
        text: 'Налаштування Телеграм каналу успішно збережено'
      });
    } catch (err: any) {
      console.error('Failed to save Telegram backup settings:', err);
      const errMsg = err?.response?.data?.error || err?.message || 'Не вдалося зберегти налаштування';
      setTelegramMessage({ type: 'error', text: errMsg });
    } finally {
      setTelegramSaving(false);
    }
  };

  const loadBackups = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await BackupService.getBackups();
      setBackups(data || []);
    } catch (err: any) {
      console.error('Failed to load backups:', err);
      const errMsg = err?.response?.data?.error || err?.message || 'Помилка завантаження резервних копій';
      setError(errMsg);
      setBackups([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreating(true);
    setError(null);
    try {
      await BackupService.createBackup();
      await loadBackups();
    } catch (err: any) {
      console.error('Failed to create backup:', err);
      const errMsg = err?.response?.data?.error || err?.response?.data?.details || 'Не вдалося створити резервну копію';
      alert(`Помилка: ${errMsg}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (filename: string) => {
    setActionLoading(filename);
    try {
      await BackupService.downloadBackup(filename);
    } catch (err: any) {
      console.error('Failed to download backup:', err);
      alert('Помилка при завантаженні файлу бекапу');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (filename: string) => {
    if (!window.confirm(t('common.confirmDelete', `Ви дійсно бажаєте видалити резервну копію ${filename}?`))) {
      return;
    }

    setActionLoading(filename);
    try {
      await BackupService.deleteBackup(filename);
      setBackups(prev => prev.filter(b => b.filename !== filename));
    } catch (err: any) {
      console.error('Failed to delete backup:', err);
      alert('Помилка при видаленні резервної копії');
    } finally {
      setActionLoading(null);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes || isNaN(bytes)) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const totalSize = (backups || []).reduce((acc, b) => acc + (b.size || 0), 0);
  const lastBackup = backups && backups.length > 0 ? backups[0].createdAt : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-gray-800 p-6 shadow rounded-lg gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Database className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            {t('admin.backups', 'База даних & Резервні копії')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Автоматичне щоденне копіювання та ручне управління дампами PostgreSQL
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={loadBackups}
            disabled={loading || creating}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-md transition-colors text-sm font-medium"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            {t('common.refresh', 'Оновити')}
          </button>

          <button
            onClick={handleCreateBackup}
            disabled={creating}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors text-sm font-medium disabled:opacity-50"
          >
            {creating ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            {creating ? 'Створення бекапу...' : 'Створити резервну копію'}
          </button>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3 items-center text-red-700 dark:text-red-300 text-sm font-medium">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow flex items-center gap-4">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
            <Database size={24} />
          </div>
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Всього копій</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{(backups || []).length}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow flex items-center gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 rounded-lg">
            <HardDrive size={24} />
          </div>
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Загальний розмір</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{formatSize(totalSize)}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow flex items-center gap-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg">
            <Clock size={24} />
          </div>
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Останній бекап</div>
            <div className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {lastBackup ? new Date(lastBackup).toLocaleString('uk-UA') : 'Відсутній'}
            </div>
          </div>
        </div>
      </div>

      {/* Info Notice */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 flex gap-3 items-start">
        <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
          <p className="font-semibold">Правило збереження бекапів (Retention Policy):</p>
          <p>
            Автоматичний розклад здійснює створення копії щодня. На локальному диску зберігаються останні 7 дампів, а копії автоматично надсилаються у налаштований Телеграм канал.
          </p>
        </div>
      </div>

      {/* Telegram Channel Settings Block */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 rounded-lg">
              <Send size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Налаштування Телеграм каналу
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Вкажіть токен бота та ID каналу/чату для автоматичної відправки резервних копій
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium self-start sm:self-center ${
              telegramConfigured
                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${telegramConfigured ? 'bg-green-500' : 'bg-gray-400'}`} />
            {telegramConfigured ? 'Підключено' : 'Не налаштовано'}
          </span>
        </div>

        <form onSubmit={handleSaveTelegramSettings} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="telegram-bot-token"
                className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                TELEGRAM_BOT_TOKEN
              </label>
              <div className="relative">
                <input
                  id="telegram-bot-token"
                  type={showToken ? 'text' : 'password'}
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  disabled={telegramLoading || telegramSaving}
                  placeholder="1234567890:AAH..."
                  autoComplete="off"
                  className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 pr-10 text-sm font-mono text-gray-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  title={showToken ? 'Приховати токен' : 'Показати токен'}
                >
                  {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="telegram-chat-id"
                className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                TELEGRAM_CHAT_ID
              </label>
              <input
                id="telegram-chat-id"
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                disabled={telegramLoading || telegramSaving}
                placeholder="-1001234567890"
                autoComplete="off"
                className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-mono text-gray-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div>
              {telegramMessage && (
                <div
                  className={`flex items-center gap-2 text-sm font-medium ${
                    telegramMessage.type === 'success'
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {telegramMessage.type === 'success' ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertTriangle size={16} />
                  )}
                  <span>{telegramMessage.text}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={telegramLoading || telegramSaving}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors text-sm font-medium disabled:opacity-50"
            >
              {telegramSaving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {telegramSaving ? 'Збереження...' : 'Зберегти'}
            </button>
          </div>
        </form>

        {/* Collapsible Setup Instructions */}
        <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={() => setShowTelegramGuide((prev) => !prev)}
            className="flex items-center justify-between w-full text-left text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
          >
            <span className="flex items-center gap-2">
              <HelpCircle size={16} />
              Інструкція з налаштування та підключення Telegram каналу
            </span>
            {showTelegramGuide ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showTelegramGuide && (
            <div className="mt-3 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 p-4 text-xs text-gray-700 dark:text-gray-300 space-y-2.5">
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  <span className="font-semibold text-gray-900 dark:text-white">Створіть бота:</span>{' '}
                  відкрийте в Telegram <code className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">@BotFather</code>, надішліть команду{' '}
                  <code className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">/newbot</code>, введіть назву та username (має закінчуватись на{' '}
                  <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">bot</code>). Скопіюйте отриманий <strong>HTTP API Token</strong> у поле{' '}
                  <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">TELEGRAM_BOT_TOKEN</code>.
                </li>
                <li>
                  <span className="font-semibold text-gray-900 dark:text-white">Створіть приватний канал:</span>{' '}
                  у Telegram створіть новий приватний канал для архіву бекапів (наприклад, <em>RemoteOrder BackUp</em>).
                </li>
                <li>
                  <span className="font-semibold text-gray-900 dark:text-white">Додайте бота адміністратором:</span>{' '}
                  відкрийте налаштування каналу → <strong>Адміністратори</strong> → додайте вашого бота та надайте право <strong>«Публікувати повідомлення»</strong>.
                </li>
                <li>
                  <span className="font-semibold text-gray-900 dark:text-white">Отримайте ID каналу (<code className="font-mono">TELEGRAM_CHAT_ID</code>):</span>{' '}
                  напишіть у канал будь-яке повідомлення (наприклад, <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">test</code>), після чого відкрийте в браузері:{' '}
                  <code className="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono break-all">
                    https://api.telegram.org/bot&lt;ВАШ_ТОКЕН&gt;/getUpdates
                  </code>{' '}
                  та знайдіть значення <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">"chat":&#123;"id":-100...&#125;</code>. Скопіюйте це число разом зі знаком мінус у поле{' '}
                  <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">TELEGRAM_CHAT_ID</code>{' '}
                  (або перешліть повідомлення з каналу боту <code className="px-1 py-0.5 rounded bg-gray-200 dark:bg-gray-800 font-mono">@RawDataBot</code>).
                </li>
                <li>
                  <span className="font-semibold text-gray-900 dark:text-white">Збережіть та перевірте:</span>{' '}
                  натисніть <strong>«Зберегти»</strong>, а потім <strong>«Створити резервну копію»</strong> у верхній частині сторінки — стиснутий дамп <code className="font-mono">.sql.gz</code> автоматично надійде в канал.
                </li>
              </ol>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                Примітка: Telegram Bot API підтримує файли розміром до 50 MB. Щоденний автобекап також автоматично надсилається в цей канал.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Backups List Table */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Назва файлу
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Дата створення
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Розмір
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Дії
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                  Завантаження списку бекапів...
                </td>
              </tr>
            ) : !backups || backups.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400 space-y-2">
                  <p className="font-medium">Резервних копій у локальній папці сервера поки немає.</p>
                  <p className="text-xs text-gray-400">
                    Це трапляється після перезапуску контейнера або розгортання на хмарному хостингу.
                  </p>
                  <button
                    onClick={handleCreateBackup}
                    disabled={creating}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium mt-2"
                  >
                    <Plus size={14} />
                    Створити перший бекап зараз
                  </button>
                </td>
              </tr>
            ) : (
              backups.map((backup) => (
                <tr key={backup.filename} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white font-mono">
                    {backup.filename}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                    {new Date(backup.createdAt).toLocaleString('uk-UA')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 font-mono">
                    {formatSize(backup.size)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleDownload(backup.filename)}
                        disabled={actionLoading === backup.filename}
                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1 text-xs font-semibold"
                        title="Завантажити"
                      >
                        <Download size={16} />
                        Скачати
                      </button>

                      <button
                        onClick={() => handleDelete(backup.filename)}
                        disabled={actionLoading === backup.filename}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 flex items-center gap-1 text-xs font-semibold"
                        title="Видалити"
                      >
                        <Trash2 size={16} />
                        Видалити
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
