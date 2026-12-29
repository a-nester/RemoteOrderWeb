import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Counterparty, CounterpartyGroup } from "../../types/counterparty";
import { CounterpartyService } from "../../services/counterparty.service";
import CounterpartyForm from "./CounterpartyForm";
import { Plus, UserPlus, Folder, ArrowLeft, ChevronRight, CornerLeftUp, Home } from "lucide-react";
import { useListHighlight, HIGHLIGHT_ROW_CLASS } from "../../hooks/useListHighlight";

export default function Counterparties() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);
  const [groups, setGroups] = useState<CounterpartyGroup[]>([]);
  const [loading, setLoading] = useState(true);

  // Navigation State synced with URL (?groupId=...) so browser Back/Forward works too
  const rawGroupId = searchParams.get("groupId");

  // UI State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCounterparty, setEditingCounterparty] =
    useState<Counterparty | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const { isHighlighted, getHighlightProps, triggerHighlight } = useListHighlight({
    ready: !loading,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cpData, groupData] = await Promise.all([
        CounterpartyService.getAll(),
        CounterpartyService.getGroups(),
      ]);
      setCounterparties(cpData);
      setGroups(groupData);
    } catch (error) {
      console.error("Error loading data", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCounterparty = () => {
    setEditingCounterparty(null);
    setIsFormOpen(true);
  };

  const handleEditCounterparty = (cp: Counterparty) => {
    setEditingCounterparty(cp);
    setIsFormOpen(true);
  };

  const handleSaveCounterparty = async (data: Partial<Counterparty>) => {
    try {
      let targetId: string | undefined;
      if (editingCounterparty) {
        const updated = await CounterpartyService.update(editingCounterparty.id, data);
        targetId = updated?.id || editingCounterparty.id;
      } else {
        const created = await CounterpartyService.create(data);
        targetId = created?.id;
      }
      setIsFormOpen(false);
      await loadData();
      if (targetId) triggerHighlight(targetId);
    } catch (error: any) {
      console.error("Failed to save counterparty", error);
      const message = error?.response?.data?.error || "Не вдалося зберегти контрагента";
      alert(message);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await CounterpartyService.createGroup(
        newGroupName,
        currentGroupId || undefined,
      );
      setNewGroupName("");
      setIsGroupModalOpen(false);
      await loadData();
      if (created?.id) triggerHighlight(`group-${created.id}`);
    } catch (error) {
      console.error("Failed to create group", error);
    }
  };

  const groupsById = useMemo(() => {
    const map = new Map<string, CounterpartyGroup>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  // Resolve active group safely (fall back to root if groupId is invalid/deleted)
  const currentGroup = useMemo(() => {
    if (!rawGroupId) return null;
    return groupsById.get(rawGroupId) || null;
  }, [rawGroupId, groupsById]);

  const currentGroupId = currentGroup ? currentGroup.id : null;

  // Build breadcrumb path from root down to currentGroup (with cycle protection)
  const breadcrumbs = useMemo(() => {
    const path: CounterpartyGroup[] = [];
    const visited = new Set<string>();
    let cursor: CounterpartyGroup | null | undefined = currentGroup;
    while (cursor && !visited.has(cursor.id)) {
      visited.add(cursor.id);
      path.unshift(cursor);
      cursor = cursor.parentId ? groupsById.get(cursor.parentId) : null;
    }
    return path;
  }, [currentGroup, groupsById]);

  const navigateToGroup = (groupId: string | null) => {
    if (groupId === currentGroupId) return;
    if (groupId) {
      setSearchParams({ groupId });
    } else {
      setSearchParams({});
    }
  };

  const handleNavigateUp = () => {
    if (!currentGroup) return;
    const leavingGroupId = currentGroup.id;
    const parentId =
      currentGroup.parentId && groupsById.has(currentGroup.parentId)
        ? currentGroup.parentId
        : null;
    navigateToGroup(parentId);
    triggerHighlight(`group-${leavingGroupId}`);
  };

  const filteredCounterparties = counterparties.filter((cp) =>
    currentGroupId ? cp.groupId === currentGroupId : !cp.groupId,
  );

  const currentGroups = currentGroupId
    ? groups.filter((g) => g.parentId === currentGroupId)
    : groups.filter((g) => !g.parentId);

  const getGroupChildrenCount = (groupId: string) => {
    const subGroups = groups.filter((g) => g.parentId === groupId).length;
    const directItems = counterparties.filter((cp) => cp.groupId === groupId).length;
    return subGroups + directItems;
  };

  if (loading) return <div>{t("common.loading")}</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 bg-white p-4 shadow rounded-lg sticky top-0 z-10 dark:bg-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {currentGroupId && (
              <button
                onClick={handleNavigateUp}
                title="На рівень вище"
                className="p-2 hover:bg-gray-100 rounded-full dark:hover:bg-gray-700 shrink-0"
              >
                <ArrowLeft
                  size={20}
                  className="text-gray-600 dark:text-gray-300"
                />
              </button>
            )}
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white truncate">
              {currentGroup
                ? currentGroup.name
                : t("menu.counterparties", "Counterparties")}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <button
              onClick={() => setIsGroupModalOpen(true)}
              className="flex items-center justify-center flex-1 md:flex-none gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200"
            >
              <Plus size={18} />
              Додати групу
            </button>
            <button
              onClick={handleCreateCounterparty}
              className="flex items-center justify-center flex-1 md:flex-none gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              <UserPlus size={18} />
              {t("common.add")} {t("menu.counterparties", "Counterparty")}
            </button>
          </div>
        </div>

        {/* Breadcrumbs navigation */}
        {breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1 text-sm text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-700"
          >
            <button
              type="button"
              onClick={() => navigateToGroup(null)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Home size={14} />
              <span>{t("menu.counterparties", "Контрагенти")}</span>
            </button>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <div key={crumb.id} className="inline-flex items-center gap-1">
                  <ChevronRight size={14} className="text-gray-400 shrink-0" />
                  {isLast ? (
                    <span className="px-1.5 py-0.5 font-semibold text-gray-900 dark:text-white">
                      {crumb.name}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigateToGroup(crumb.id)}
                      className="px-1.5 py-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {crumb.name}
                    </button>
                  )}
                </div>
              );
            })}
          </nav>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Price Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Територія
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Contact
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {t("common.actions")}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {/* Go Up One Level Row */}
            {currentGroupId && (
              <tr
                className="bg-gray-50/70 dark:bg-gray-800/70 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                onClick={handleNavigateUp}
              >
                <td className="px-6 py-3 whitespace-nowrap" colSpan={6}>
                  <div className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-300">
                    <CornerLeftUp className="h-4 w-4 mr-3 text-gray-500 dark:text-gray-400" />
                    <span>.. (На рівень вище)</span>
                  </div>
                </td>
              </tr>
            )}

            {/* Render Subgroups */}
            {currentGroups.map((group) => {
              const count = getGroupChildrenCount(group.id);
              const groupRowKey = `group-${group.id}`;
              const highlighted = isHighlighted(groupRowKey);
              return (
                <tr
                  {...getHighlightProps(groupRowKey)}
                  key={groupRowKey}
                  className={`cursor-pointer ${
                    highlighted
                      ? HIGHLIGHT_ROW_CLASS
                      : "hover:bg-gray-50 dark:hover:bg-gray-700"
                  }`}
                  onClick={() => navigateToGroup(group.id)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Folder className="h-5 w-5 text-yellow-500 mr-3 shrink-0" />
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {group.name}
                      </div>
                      <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">
                        ({count})
                      </span>
                    </div>
                  </td>
                  <td colSpan={5}></td>
                </tr>
              );
            })}

            {/* Empty folder hint */}
            {currentGroups.length === 0 && filteredCounterparties.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  У цій папці поки немає груп або контрагентів
                </td>
              </tr>
            )}

            {/* Render Counterparties */}
            {filteredCounterparties.map((cp) => {
              const highlighted = isHighlighted(cp.id);
              return (
              <tr
                {...getHighlightProps(cp.id)}
                key={cp.id}
                className={
                  highlighted
                    ? HIGHLIGHT_ROW_CLASS
                    : "hover:bg-gray-50 dark:hover:bg-gray-700"
                }
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {cp.name}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {cp.phone}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex gap-1">
                    {cp.isBuyer && (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        Buyer
                      </span>
                    )}
                    {cp.isSeller && (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        Seller
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {cp.priceTypeName || "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {cp.territoryName ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
                      {cp.territoryName}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs italic">не задано</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {cp.contactPerson || "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditCounterparty(cp);
                    }}
                    className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 mr-4"
                  >
                    {t("common.edit")}
                  </button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isFormOpen && (
        <CounterpartyForm
          counterparty={editingCounterparty}
          groups={groups}
          defaultGroupId={editingCounterparty ? undefined : currentGroupId || undefined}
          onSave={handleSaveCounterparty}
          onCancel={() => {
            const editedId = editingCounterparty?.id;
            setIsFormOpen(false);
            if (editedId) triggerHighlight(editedId);
          }}
        />
      )}

      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-sm p-6">
            <h2 className="text-xl font-bold mb-4 dark:text-white">
              New Group
            </h2>
            <form onSubmit={handleCreateGroup}>
              <input
                type="text"
                placeholder="Group Name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white mb-4"
                required
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
