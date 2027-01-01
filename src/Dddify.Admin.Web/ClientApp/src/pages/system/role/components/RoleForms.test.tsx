import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { getAllPermissions } from '@/services/v1/permission';
import {
  assignRolePermissions,
  createRole,
  getRoleDetail,
  getRolePermissions,
  updateRole,
} from '@/services/v1/role';

import AssignPermissionsForm from './AssignPermissionsForm';
import RoleForm from './RoleForm';

vi.mock('@/services/v1/role', () => ({
  getRoleDetail: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  assignRolePermissions: vi.fn(),
  getRolePermissions: vi.fn(),
}));
vi.mock('@/services/v1/permission', () => ({ getAllPermissions: vi.fn() }));
vi.mock('@umijs/max', () => {
  const formatMessage = ({ id }: { id: string }) => id;
  return {
    useIntl: () => ({ formatMessage }),
    FormattedMessage: formatMessage,
  };
});
const role = {
  id: 'r',
  name: 'Reader',
  description: 'Read only',
  order: 3,
  isDefault: true,
  isPreset: false,
  assignedUserCount: 0,
  concurrencyStamp: 'v1',
};
const permissions = ['child', 'root', 'other'].map((id) => ({
  id,
  code: id,
  name: id,
  type: id === 'root' ? 'Catalog' : id === 'child' ? 'Button' : 'Menu',
  order: 0,
  parentId: id === 'child' ? 'root' : null,
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getRoleDetail).mockResolvedValue({ success: true, data: role });
  vi.mocked(updateRole).mockResolvedValue({ success: true });
  vi.mocked(getAllPermissions).mockResolvedValue({
    success: true,
    data: permissions,
  });
  vi.mocked(getRolePermissions).mockResolvedValue({
    success: true,
    data: [{ permissionId: 'root' }],
  });
  vi.mocked(assignRolePermissions).mockResolvedValue({ success: true });
});

function setup(mode: 'create' | 'edit' | 'permissions') {
  const client = new QueryClient();
  const props = { onClose: vi.fn(), onSuccess: vi.fn() };
  render(
    <QueryClientProvider client={client}>
      {mode === 'permissions' ? (
        <AssignPermissionsForm role={role} {...props} />
      ) : (
        <RoleForm roleId={mode === 'edit' ? role.id : undefined} {...props} />
      )}
    </QueryClientProvider>,
  );
  return { client, ...props };
}

const save = () => screen.getByRole('button', { name: 'common.button.save' });

it('validates required fields without fetching details', async () => {
  setup('create');
  await screen.findByText('role.label.name');
  expect(getRoleDetail).not.toHaveBeenCalled();
  expect(screen.getByRole('combobox')).toBeInTheDocument();
  expect(screen.queryByText('common.label.no')).not.toBeInTheDocument();
  expect(screen.queryByText('common.label.yes')).not.toBeInTheDocument();
  fireEvent.click(save());
  await screen.findAllByText('form.rules.required');
  expect(createRole).not.toHaveBeenCalled();
});

it('creates a non-default role without a concurrency stamp', async () => {
  vi.mocked(createRole).mockResolvedValue({ success: true });
  const { onSuccess } = setup('create');
  const [name, description] = await screen.findAllByRole('textbox');
  fireEvent.change(name, { target: { value: 'Support' } });
  fireEvent.change(description, { target: { value: 'First line' } });
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });
  fireEvent.click(save());
  await screen.findByText('form.rules.required');
  expect(createRole).not.toHaveBeenCalled();
  fireEvent.mouseDown(screen.getByRole('combobox'));
  fireEvent.click(await screen.findByText('common.label.no'));
  fireEvent.click(save());
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(createRole).toHaveBeenCalledWith({
    name: 'Support',
    order: 5,
    description: 'First line',
    isDefault: false,
  });
});

it('shows an existing non-default role as No', async () => {
  vi.mocked(getRoleDetail).mockResolvedValueOnce({
    success: true,
    data: { ...role, isDefault: false },
  });
  setup('edit');
  expect(await screen.findByText('common.label.no')).toBeInTheDocument();
});

it('submits a boolean when the default role selection changes', async () => {
  const { onSuccess } = setup('edit');
  await screen.findByText('common.label.yes');
  fireEvent.mouseDown(screen.getByRole('combobox'));
  fireEvent.click(await screen.findByText('common.label.no'));
  fireEvent.click(save());
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(updateRole).toHaveBeenCalledWith(
    { id: role.id },
    expect.objectContaining({ isDefault: false }),
  );
});

it('retries a failed detail and saves the original concurrency stamp', async () => {
  vi.mocked(getRoleDetail).mockResolvedValueOnce({ success: false });
  const { client, onSuccess, onClose } = setup('edit');
  const retry = await screen.findByText('common.button.retry');
  expect(save()).toBeDisabled();
  fireEvent.click(retry);
  fireEvent.change(await screen.findByDisplayValue(role.name), {
    target: { value: 'Editor' },
  });
  await client.invalidateQueries({ queryKey: ['roles'] });
  fireEvent.click(save());
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(getRoleDetail).toHaveBeenCalledTimes(2);
  expect(updateRole).toHaveBeenCalledWith(
    { id: 'r' },
    {
      name: 'Editor',
      order: 3,
      isDefault: true,
      description: 'Read only',
      concurrencyStamp: 'v1',
    },
  );
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

it('blocks unchanged and empty assignments and saves a changed selection', async () => {
  const { onSuccess } = setup('permissions');
  const selectAll = await screen.findByText('role.toolbar.selectAll');
  expect(save()).toBeDisabled();
  const checkbox = screen.getByRole('checkbox', {
    name: 'role.toolbar.selectAll',
  });
  expect(checkbox).toBePartiallyChecked();
  fireEvent.click(selectAll);
  expect(checkbox).toBeChecked();
  expect(save()).toBeEnabled();
  fireEvent.click(selectAll);
  expect(
    screen.getByText('role.assignPermissions.required'),
  ).toBeInTheDocument();
  expect(save()).toBeDisabled();
  fireEvent.click(screen.getByText('role.toolbar.selectAll'));
  fireEvent.click(save());
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(assignRolePermissions).toHaveBeenCalledWith({ id: role.id }, [
    'child',
    'root',
    'other',
  ]);
});

it('blocks unknown permissions until reloaded', async () => {
  vi.mocked(getRolePermissions).mockResolvedValueOnce({
    success: true,
    data: [{ permissionId: 'gone' }],
  });
  setup('permissions');
  await screen.findByText('role.assignPermissions.conflict');
  expect(save()).toBeDisabled();
  fireEvent.click(screen.getByText('common.button.retry'));
  await screen.findByText('role.toolbar.selectAll');
  expect(save()).toBeDisabled();
  expect(assignRolePermissions).not.toHaveBeenCalled();
});

it('aligns localized type tags with permission names and hides type icons', async () => {
  setup('permissions');
  await screen.findByText('role.toolbar.selectAll');
  for (const [name, type, color] of [
    ['root', 'catalog', 'purple'],
    ['other', 'menu', 'blue'],
    ['child', 'button', 'cyan'],
  ]) {
    const title = screen.getByText(name);
    const row = title.closest('.ant-tree-treenode');
    const tag = screen.getByText(`permission.type.${type}`);
    expect(row).toContainElement(tag);
    expect(tag).toHaveClass(`ant-tag-${color}`);
    expect(tag.parentElement).toHaveStyle({ height: '32px' });
    expect(row?.querySelector('.ant-tree-iconEle')).toBeNull();
  }
});

it('filters by name, keeps parent paths and restores collapsed branches', async () => {
  setup('permissions');
  const input = await screen.findByPlaceholderText(
    'role.assignPermissions.searchPlaceholder',
  );
  const all = screen.getByRole('checkbox', { name: 'role.toolbar.selectAll' });
  fireEvent.click(screen.getByText('role.toolbar.collapseAll'));
  fireEvent.change(input, { target: { value: ' CHILD ' } });
  expect(
    await screen.findByText('child', { selector: 'mark' }),
  ).toBeInTheDocument();
  expect(screen.getByText('root')).toBeInTheDocument();
  expect(screen.getByText('permission.type.button')).toBeInTheDocument();
  expect(screen.queryByText('permission.type.menu')).not.toBeInTheDocument();
  expect(screen.queryByText('other')).not.toBeInTheDocument();
  expect(all).toBeDisabled();
  expect(all).toBePartiallyChecked();
  expect(save()).toBeDisabled();
  fireEvent.change(input, { target: { value: 'missing' } });
  expect(screen.getByText('role.assignPermissions.empty')).toBeInTheDocument();
  fireEvent.change(input, { target: { value: '' } });
  expect(screen.getByText('role.toolbar.expandAll')).toBeInTheDocument();
  expect(screen.getByText('other')).toBeInTheDocument();
  expect(all).toBeEnabled();
  expect(save()).toBeDisabled();
});

it('keeps hidden selections and applies ancestor rules while searching', async () => {
  vi.mocked(getRolePermissions).mockResolvedValueOnce({
    success: true,
    data: [{ permissionId: 'other' }],
  });
  setup('permissions');
  const input = await screen.findByPlaceholderText(
    'role.assignPermissions.searchPlaceholder',
  );
  fireEvent.change(input, { target: { value: 'child' } });
  const child = await screen.findByText('child', { selector: 'mark' });
  const box = child
    .closest('.ant-tree-treenode')
    ?.querySelector('.ant-tree-checkbox');
  if (!box) throw new Error('Missing child checkbox');
  fireEvent.click(box);
  expect(save()).toBeEnabled();
  fireEvent.click(save());
  await waitFor(() =>
    expect(assignRolePermissions).toHaveBeenCalledWith({ id: role.id }, [
      'other',
      'child',
      'root',
    ]),
  );
});
