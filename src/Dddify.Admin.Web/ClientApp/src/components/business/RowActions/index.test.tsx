import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import access from '@/access';
import RowActions from './index';

vi.mock('@umijs/max', () => ({
  useAccess: () => rights,
  useIntl: () => ({ formatMessage: () => 'More' }),
}));

const rights = access({
  currentUser: { permissions: ['edit', 'delete'] } as API.CurrentUserDto,
});
const more = () => screen.getByRole('button', { name: 'More' });

it('checks any and all permissions and rejects empty sets', () => {
  expect(rights.hasAny('read', 'edit')).toBe(true);
  expect(rights.hasAll('read', 'edit')).toBe(false);
  expect(rights.hasAll('edit', 'delete')).toBe(true);
  expect(rights.hasAny()).toBe(false);
  expect(rights.hasAll()).toBe(false);
});

it('shows a placeholder without an empty menu when all actions are filtered', () => {
  render(
    <RowActions
      items={[
        { key: 'hidden', visible: false, label: 'Hidden', onClick: vi.fn() },
        { key: 'custom', permission: 'read', render: <span>Read</span> },
        {
          key: 'menu',
          permission: ['read', 'add'],
          dropdown: true,
          label: 'Add',
          onClick: vi.fn(),
        },
      ]}
    />,
  );
  expect(screen.getByText('-')).toBeVisible();
  expect(screen.queryByRole('button')).toBeNull();
});

it('renders custom triggers and authorized inline buttons', () => {
  const click = vi.fn();
  render(
    <RowActions
      items={[
        { key: 'custom', permission: 'edit', render: <span>Edit</span> },
        {
          key: 'inline',
          permission: ['read', 'edit'],
          label: 'Assign',
          onClick: click,
        },
      ]}
    />,
  );
  expect(screen.getByText('Edit')).toBeVisible();
  fireEvent.click(screen.getByText('Assign'));
  expect(click).toHaveBeenCalledOnce();
  expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
});

it('keeps a single authorized action in the menu without a leading divider', async () => {
  const click = vi.fn();
  render(
    <RowActions
      items={[
        {
          key: 'reset',
          permission: 'reset',
          dropdown: true,
          label: 'Reset',
          onClick: vi.fn(),
        },
        {
          key: 'delete',
          permission: 'delete',
          dropdown: true,
          divider: true,
          label: 'Delete',
          onClick: click,
        },
      ]}
    />,
  );
  fireEvent.click(more());
  fireEvent.click(await screen.findByText('Delete'));
  expect(screen.queryByText('Reset')).toBeNull();
  expect(document.querySelector('.ant-dropdown-menu-item-divider')).toBeNull();
  expect(click).toHaveBeenCalledOnce();
});

it('separates disabled deletion and explains the restriction', async () => {
  const click = vi.fn();
  render(
    <RowActions
      items={[
        { key: 'reset', dropdown: true, label: 'Reset', onClick: vi.fn() },
        {
          key: 'delete',
          permission: 'delete',
          dropdown: true,
          divider: true,
          danger: true,
          disabled: true,
          disabledReason: 'Built-in',
          label: 'Delete',
          onClick: click,
        },
      ]}
    />,
  );
  fireEvent.click(more());
  const item = (await screen.findByText('Delete')).closest('li');
  expect(item).toHaveAttribute('aria-disabled', 'true');
  expect(
    document.querySelector('.ant-dropdown-menu-item-divider'),
  ).not.toBeNull();
  const trigger = item?.querySelector('span[style*="absolute"]');
  if (!trigger) throw new Error('Missing disabled action tooltip trigger');
  fireEvent.click(trigger);
  expect(click).not.toHaveBeenCalled();
  fireEvent.mouseOver(trigger);
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Built-in');
});

it('disables restricted inline actions and shows the reason', async () => {
  const onClick = vi.fn();
  render(
    <RowActions
      items={[
        { key: 'edit', label: 'Edit', onClick: vi.fn() },
        {
          key: 'delete',
          label: 'Delete',
          permission: 'delete',
          danger: true,
          disabled: true,
          disabledReason: 'Preset',
          onClick,
        },
      ]}
    />,
  );
  const button = screen.getByRole('button', { name: 'Delete' });
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(onClick).not.toHaveBeenCalled();
  const wrapper = button.parentElement;
  if (!wrapper) throw new Error('Missing tooltip wrapper');
  fireEvent.mouseOver(wrapper);
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Preset');
});
