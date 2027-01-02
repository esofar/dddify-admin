import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  getAllDepartments,
  getDepartmentDetail,
  searchDepartments,
  updateDepartment,
} from '@/services/v1/department';
import { getLookupActiveItems } from '@/services/v1/lookup';
import DepartmentForm, {
  type DepartmentFormState,
} from './components/DepartmentForm';
import {
  buildDepartmentTree,
  filterDepartmentTree,
  toDepartmentSelectNodes,
} from './departmentTreeUtils';
import DepartmentPage from './index';

vi.mock('@/services/v1/department', () => ({
  getAllDepartments: vi.fn(),
  getDepartmentDetail: vi.fn(),
  updateDepartment: vi.fn(),
  createDepartment: vi.fn(),
  deleteDepartment: vi.fn(),
  searchDepartments: vi.fn(),
}));
vi.mock('@/services/v1/lookup', () => ({ getLookupActiveItems: vi.fn() }));
const allowed = new Set<string>();
vi.mock('@umijs/max', () => {
  const formatMessage = ({ id }: { id: string }) => id;
  return {
    useIntl: () => ({ formatMessage }),
    FormattedMessage: formatMessage,
    useAccess: () => ({
      has: (key: string) => allowed.has(key),
      hasAny: (...keys: string[]) => keys.some((key) => allowed.has(key)),
    }),
  };
});

const root = {
  id: 'r',
  name: 'Group',
  parentId: null,
  fullName: 'Group',
  type: 'team',
  leader: { id: 'u', name: 'Alice' },
  order: 2,
  isEnabled: true,
};
const child = { ...root, id: 'c', name: 'Sales', parentId: 'r' };
const leaf = {
  ...child,
  id: 'l',
  name: 'West',
  parentId: 'c',
  isEnabled: false,
};
const items = [root, child, leaf];
beforeEach(() => {
  vi.clearAllMocks();
  allowed.clear();
  vi.mocked(getLookupActiveItems).mockResolvedValue({
    success: true,
    data: [{ value: 'team', label: 'Team' }],
  });
  vi.mocked(searchDepartments).mockResolvedValue({
    success: true,
    data: items,
  });
  vi.mocked(getAllDepartments).mockResolvedValue({
    success: true,
    data: items,
  });
  vi.mocked(getDepartmentDetail).mockResolvedValue({
    success: true,
    data: { ...child, concurrencyStamp: 'v1' },
  });
  vi.mocked(updateDepartment).mockResolvedValue({ success: true });
});
function setup(state?: DepartmentFormState) {
  const props = { onClose: vi.fn(), onSuccess: vi.fn() };
  render(
    <QueryClientProvider client={new QueryClient()}>
      {state ? <DepartmentForm state={state} {...props} /> : <DepartmentPage />}
    </QueryClientProvider>,
  );
  return props;
}
it('preserves ancestor paths and distinguishes false from an empty filter', () => {
  const { roots, parents } = buildDepartmentTree(items);
  expect(filterDepartmentTree(roots, {}).defaultExpandedKeys).toEqual(['r']);
  for (const isEnabled of [false, 'false']) {
    const view = filterDepartmentTree(roots, {
      name: ' west ',
      type: 'team',
      isEnabled,
    });
    expect(view.rows[0].children?.[0].children?.[0].id).toBe('l');
    expect(view.branches.sort()).toEqual(['c', 'r']);
  }
  expect(
    filterDepartmentTree(roots, { name: 'West', isEnabled: true }).rows,
  ).toHaveLength(0);
  expect(
    filterDepartmentTree(roots, { name: 'Group' }).rows[0].children,
  ).toBeUndefined();
  expect(parents.has('r')).toBe(true);
});
it('disables inactive departments and the entire edited subtree', () => {
  expect(
    toDepartmentSelectNodes(
      [...items, { ...leaf, id: 'x', isEnabled: true }],
      'c',
    ).map((x) => x.disabled),
  ).toEqual([false, true, true, true]);
  expect(toDepartmentSelectNodes(items).map((x) => x.disabled)).toEqual([
    false,
    false,
    true,
  ]);
});
it('loads only the list for read-only access', async () => {
  setup();
  await screen.findByText('Sales');
  expect(screen.queryByText('department.label.option')).toBeNull();
  expect(screen.queryByText('department.action.create')).toBeNull();
  expect(getAllDepartments).not.toHaveBeenCalled();
  expect(getDepartmentDetail).not.toHaveBeenCalled();
});
it('keeps parent deletion disabled after filtering out children', async () => {
  allowed.add('system:department:delete');
  setup();
  await screen.findByText('Sales');
  const input = screen.getAllByRole('textbox')[0];
  fireEvent.change(input, { target: { value: 'Group' } });
  const form = input.closest('form');
  if (!form) throw new Error('Missing search form');
  fireEvent.submit(form);
  await waitFor(() => expect(screen.queryByText('Sales')).toBeNull());
  fireEvent.click(screen.getByLabelText('common.button.more'));
  expect(
    (await screen.findByText('common.button.delete')).closest(
      '[role="menuitem"]',
    ),
  ).toHaveAttribute('aria-disabled', 'true');
  expect(searchDepartments).toHaveBeenCalledOnce();
});
it('preselects the parent without fetching a detail for creation', async () => {
  setup({ mode: 'create', parentId: 'r' });
  expect(await screen.findByTitle('Group')).toBeVisible();
  expect(screen.getByRole('spinbutton')).toHaveDisplayValue('');
  expect(screen.getByText('common.button.enable')).toBeVisible();
  expect(getDepartmentDetail).not.toHaveBeenCalled();
});
it('retries failed detail loading and preserves the leader and concurrency stamp', async () => {
  vi.mocked(getDepartmentDetail).mockResolvedValueOnce({
    success: false,
    errorMessage: 'Unavailable',
  });
  const { onSuccess } = setup({ mode: 'edit', id: 'c' });
  await screen.findByText('Unavailable');
  expect(
    screen.getByText('common.button.save').closest('button'),
  ).toBeDisabled();
  fireEvent.click(screen.getByText('common.button.retry'));
  await screen.findByText('Alice');
  fireEvent.change(screen.getByDisplayValue('Sales'), {
    target: { value: 'Support' },
  });
  fireEvent.click(screen.getByText('common.button.save'));
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(updateDepartment).toHaveBeenCalledWith(
    { id: 'c' },
    {
      name: 'Support',
      type: 'team',
      parentId: 'r',
      leaderId: 'u',
      concurrencyStamp: 'v1',
      order: 2,
      isEnabled: true,
    },
  );
});

it('displays a disabled department and submits a boolean status', async () => {
  vi.mocked(getDepartmentDetail).mockResolvedValueOnce({
    success: true,
    data: { ...child, isEnabled: false, concurrencyStamp: 'v2' },
  });
  setup({ mode: 'edit', id: 'c' });
  expect(await screen.findByText('common.button.disable')).toBeVisible();
  fireEvent.click(screen.getByText('common.button.save'));
  await waitFor(() =>
    expect(updateDepartment).toHaveBeenCalledWith(
      { id: 'c' },
      expect.objectContaining({ isEnabled: false }),
    ),
  );
});
