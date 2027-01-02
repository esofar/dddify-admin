import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  disableLookupItem,
  enableLookupItem,
  getLookupItems,
  searchLookups,
  updateLookup,
  updateLookupItem,
} from '@/services/v1/lookup';
import LookupForm from './components/LookupForm';
import LookupItemForm from './components/LookupItemForm';
import { LOOKUP_PERMISSIONS } from './data';
import LookupPage from './index';

vi.mock('@/services/v1/lookup', () => ({
  searchLookups: vi.fn(),
  disableLookupItem: vi.fn(),
  enableLookupItem: vi.fn(),
  getLookupItems: vi.fn(),
  updateLookup: vi.fn(),
  updateLookupItem: vi.fn(),
}));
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
const first = {
  id: '1',
  name: 'Departments',
  code: 'department_type',
  description: 'Organization types',
};
const second = {
  id: '2',
  name: 'Countries',
  code: 'countries',
  description: null,
};
const item = {
  id: 'x',
  label: 'Office',
  value: 'office',
  color: 'blue',
  isEnabled: true,
  isPreset: true,
  order: 0,
};
function setup(view = <LookupPage />) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {view}
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  allowed.clear();
  vi.resetAllMocks();
  vi.mocked(searchLookups).mockResolvedValue({
    success: true,
    data: { items: [first, second], total: 2 },
  });
  vi.mocked(getLookupItems).mockImplementation(async ({ id }) => ({
    success: true,
    data: [id === '1' ? item : { ...item, label: 'Canada' }],
  }));
});
it('switches the table by ID without loading items twice or exposing management actions', async () => {
  setup();
  await screen.findByText('Office');
  expect(screen.queryByText('lookup.action.create')).toBeNull();
  expect(screen.queryByText('lookup.item.label.option')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Countries/ }));
  await screen.findByText('Canada');
  expect(screen.queryByText('Office')).toBeNull();
  expect(
    vi.mocked(getLookupItems).mock.calls.map(([params]) => params.id),
  ).toEqual(['1', '2']);
});
it('virtualizes a long list and appends the next page without resetting selection', async () => {
  const items = Array.from({ length: 50 }, (_, i) => ({
    ...first,
    id: String(i + 1),
    name: `Row ${i}`,
  }));
  vi.mocked(searchLookups)
    .mockResolvedValueOnce({ success: true, data: { total: 51, items } })
    .mockResolvedValueOnce({
      success: true,
      data: { total: 51, items: [{ ...second, id: '51' }] },
    });
  setup();
  await screen.findByText('Office');
  expect(screen.queryByText('Row 49')).toBeNull();
  fireEvent.click(screen.getByText('lookup.more'));
  await waitFor(() => expect(screen.queryByText('lookup.more')).toBeNull());
  expect(vi.mocked(searchLookups).mock.calls[1][0]).toMatchObject({
    Current: 2,
    PageSize: 50,
  });
  expect(getLookupItems).toHaveBeenCalledOnce();
});
it('retries a failed list and clears stale items on an empty search', async () => {
  vi.mocked(searchLookups).mockResolvedValueOnce({ success: false });
  setup();
  fireEvent.click(await screen.findByText('common.button.retry'));
  await screen.findByText('Office');
  vi.mocked(searchLookups).mockResolvedValueOnce({
    success: true,
    data: { total: 0, items: [] },
  });
  fireEvent.change(screen.getByPlaceholderText('lookup.search.name'), {
    target: { value: ' unknown ' },
  });
  fireEvent.click(screen.getByLabelText('lookup.search'));
  await waitFor(() => expect(screen.queryByText('Office')).toBeNull());
  expect(vi.mocked(searchLookups).mock.calls.at(-1)?.[0]).toMatchObject({
    Name: 'unknown',
    Current: 1,
  });
});
it('disables deletion of preset items even for authorized operators', async () => {
  allowed.add(LOOKUP_PERMISSIONS.deleteItem);
  setup();
  await screen.findByText('Office');
  fireEvent.click(screen.getByLabelText('common.button.more'));
  expect(
    (await screen.findByText('common.button.delete')).closest(
      '[role="menuitem"]',
    ),
  ).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  expect(screen.queryByRole('separator')).toBeNull();
});
it('keeps the lookup code immutable and preserves input after a rejected save', async () => {
  vi.mocked(updateLookup)
    .mockResolvedValueOnce({ success: false, errorMessage: 'Duplicate' })
    .mockResolvedValueOnce({ success: true });
  const onSuccess = vi.fn();
  setup(<LookupForm lookup={first} onClose={vi.fn()} onSuccess={onSuccess} />);
  expect(await screen.findByDisplayValue(first.code)).toBeDisabled();
  fireEvent.change(screen.getByDisplayValue(first.name), {
    target: { value: 'Teams' },
  });
  fireEvent.click(screen.getByText('common.button.save'));
  await screen.findByText('Duplicate');
  expect(onSuccess).not.toHaveBeenCalled();
  expect(screen.getByDisplayValue('Teams')).toBeVisible();
  fireEvent.click(screen.getByText('common.button.save'));
  await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  expect(updateLookup).toHaveBeenCalledWith(
    { id: first.id },
    { name: 'Teams', description: first.description },
  );
});
it('updates the label and color without submitting the immutable item value', async () => {
  vi.mocked(updateLookupItem).mockResolvedValue({ success: true });
  setup(
    <LookupItemForm
      lookupId={first.id}
      item={item}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
  expect(await screen.findByDisplayValue(item.value)).toBeDisabled();
  fireEvent.click(screen.getByText('common.button.save'));
  await waitFor(() =>
    expect(updateLookupItem).toHaveBeenCalledWith(
      { id: first.id, itemId: item.id },
      { label: item.label, color: item.color },
    ),
  );
});

it('retries only the failed page and retains the selected lookup', async () => {
  vi.mocked(searchLookups)
    .mockResolvedValueOnce({
      success: true,
      data: { items: [first], total: 2 },
    })
    .mockResolvedValueOnce({ success: false })
    .mockResolvedValueOnce({
      success: true,
      data: { items: [second], total: 2 },
    });
  setup();
  await screen.findByText('Office');
  fireEvent.click(screen.getByText('lookup.more'));
  fireEvent.click(await screen.findByText('common.button.retry'));
  await screen.findByRole('button', { name: /Countries/ });
  expect(
    vi.mocked(searchLookups).mock.calls.map(([params]) => params.Current),
  ).toEqual([1, 2, 2]);
  expect(getLookupItems).toHaveBeenCalledOnce();
});

it.each(['enable', 'disable'] as const)(
  'shows %s only in the menu and confirms before submitting',
  async (action) => {
    allowed.add(LOOKUP_PERMISSIONS.updateItem);
    allowed.add(LOOKUP_PERMISSIONS.enableItem);
    allowed.add(LOOKUP_PERMISSIONS.disableItem);
    allowed.add(LOOKUP_PERMISSIONS.deleteItem);
    vi.mocked(getLookupItems).mockResolvedValueOnce({
      success: true,
      data: [{ ...item, isEnabled: action === 'disable', isPreset: false }],
    });
    const submit = action === 'enable' ? enableLookupItem : disableLookupItem;
    vi.mocked(submit).mockResolvedValue({ success: true });
    setup();
    await screen.findByText('common.button.edit');
    const label = `lookup.item.action.${action}`;
    expect(screen.queryByText(label)).toBeNull();
    fireEvent.click(screen.getByLabelText('common.button.more'));
    const option = await screen.findByText(label);
    const entries = screen.getAllByRole('menuitem');
    expect(entries).toHaveLength(2);
    expect(entries[0]).toContainElement(option);
    expect(entries[1]).toHaveTextContent('common.button.delete');
    expect(entries[1].previousElementSibling).toHaveAttribute(
      'role',
      'separator',
    );
    fireEvent.click(option);
    await screen.findByText(`lookup.item.confirm.${action}.description`);
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: `common.button.${action}` }),
    );
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith({ id: first.id, itemId: item.id }),
    );
  },
);
