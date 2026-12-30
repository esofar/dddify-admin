import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { request } from '@umijs/max';
import { ConfigProvider, Form } from 'antd';
import { afterEach, expect, it, vi } from 'vitest';
import ProFormUserSelect from './index';

vi.mock('@umijs/max', () => ({
  request: vi.fn(),
  useIntl: () => ({
    formatMessage: ({ id }: { id: string }) => id,
  }),
}));

afterEach(() => {
  vi.clearAllMocks();
});

it('displays and clears a single selection in the form field', () => {
  const onValuesChange = vi.fn();
  render(
    <Form
      initialValues={{ leader: { value: 'existing', label: 'Existing' } }}
      onValuesChange={onValuesChange}
    >
      <ProFormUserSelect name="leader" label="Department leader" />
    </Form>,
  );

  expect(screen.getByText('Existing')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /clear/i }));
  expect(onValuesChange).toHaveBeenCalledWith(
    { leader: null },
    expect.anything(),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('preserves users across pages and only commits changes on confirmation', async () => {
  vi.mocked(request).mockImplementation(async (path, options) => {
    expect(path).toBe('/api/v1/components/users');
    const current = options?.params?.current;
    return {
      success: true,
      data: {
        total: 11,
        items:
          current === 1
            ? [{ id: 'alice', name: 'Alice', departmentName: 'Operations' }]
            : [{ id: 'bob', name: 'Bob', departmentName: 'Support' }],
      },
    };
  });

  const queryClient = new QueryClient();
  const onValuesChange = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={{ token: { motion: false } }}>
        <Form
          initialValues={{ users: [{ value: 'existing', label: 'Existing' }] }}
          onValuesChange={onValuesChange}
        >
          <ProFormUserSelect name="users" label="Users" multiple />
        </Form>
      </ConfigProvider>
    </QueryClientProvider>,
  );

  const trigger = screen.getByRole('combobox', {
    name: 'component.userSelect.modal.title',
  });
  fireEvent.mouseDown(trigger);
  const dialog = await screen.findByRole('dialog');
  const aliceRow = (await within(dialog).findByText('Alice')).closest('tr');
  if (!aliceRow) throw new Error('Alice must be rendered in a table row');
  fireEvent.click(within(aliceRow).getByRole('checkbox'));
  fireEvent.click(within(dialog).getByTitle('2'));
  const bobRow = (await within(dialog).findByText('Bob')).closest('tr');
  if (!bobRow) throw new Error('Bob must be rendered in a table row');
  fireEvent.click(within(bobRow).getByRole('checkbox'));
  expect(onValuesChange).not.toHaveBeenCalled();

  fireEvent.click(within(dialog).getByRole('button', { name: /确\s*定|OK/ }));
  await waitFor(() =>
    expect(onValuesChange).toHaveBeenCalledWith(
      {
        users: [
          { value: 'existing', label: 'Existing' },
          { value: 'alice', label: 'Alice' },
          { value: 'bob', label: 'Bob' },
        ],
      },
      expect.anything(),
    ),
  );

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.mouseDown(trigger);
  const reopened = await screen.findByRole('dialog');
  fireEvent.click(
    within(reopened).getAllByRole('button', {
      name: 'component.userSelect.remove',
    })[0],
  );
  fireEvent.click(
    within(reopened).getByRole('button', { name: /取\s*消|Cancel/ }),
  );
  expect(onValuesChange).toHaveBeenCalledTimes(1);

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: /clear/i }));
  expect(onValuesChange).toHaveBeenLastCalledWith(
    { users: [] },
    expect.anything(),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
});
