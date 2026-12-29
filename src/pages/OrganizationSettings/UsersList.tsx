import { useState, useEffect } from "react";
import { UsersService, type User } from "../../services/users.service";
import { useTranslation } from "react-i18next";
import { Edit, User as UserIcon } from "lucide-react";
import UserFormModal from "./UserFormModal";
import { useListHighlight, HIGHLIGHT_ROW_CLASS } from "../../hooks/useListHighlight";

export default function UsersList() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const { isHighlighted, getHighlightProps, triggerHighlight } = useListHighlight({
    ready: !loading,
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await UsersService.getUsers();
      setUsers(data);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (user?: User) => {
    setEditingUser(user || null);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (userData: any) => {
    try {
      let targetId: string | undefined;
      if (editingUser) {
        const updated = await UsersService.updateUser(editingUser.id, userData);
        targetId = updated?.id || editingUser.id;
      } else {
        const created = await UsersService.createUser(userData);
        targetId = created?.id;
      }
      setIsModalOpen(false);
      await fetchUsers();
      if (targetId) triggerHighlight(targetId);
    } catch (error: any) {
      console.error("Failed to save user:", error);
      alert(error?.response?.data?.error || t("common.error", "Error saving"));
    }
  };

  if (loading)
    return (
      <div className="text-center p-8">{t("common.loading", "Loading...")}</div>
    );

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <UserIcon className="mr-3" size={24} />
          Користувачі
        </h1>
        <button
          onClick={() => handleOpenModal()}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          Додати користувача
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email (Login)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Роль
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Дії
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {users.map((user) => {
              const highlighted = isHighlighted(user.id);
              return (
              <tr
                {...getHighlightProps(user.id)}
                key={user.id}
                className={
                  highlighted
                    ? HIGHLIGHT_ROW_CLASS
                    : "hover:bg-gray-50 dark:hover:bg-gray-700/50"
                }
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                  {user.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">
                  {user.role}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => handleOpenModal(user)}
                    className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center justify-end w-full"
                  >
                    <Edit size={18} className="mr-1" /> Редагувати
                  </button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <UserFormModal
          isOpen={isModalOpen}
          onClose={() => {
            const editedId = editingUser?.id;
            setIsModalOpen(false);
            if (editedId) triggerHighlight(editedId);
          }}
          onSave={handleSaveUser}
          initialData={editingUser}
        />
      )}
    </div>
  );
}
