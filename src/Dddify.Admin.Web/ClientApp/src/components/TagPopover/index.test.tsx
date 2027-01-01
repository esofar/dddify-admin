import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import TagPopover from './index';

const items = ['Admin', 'Editor', 'Member', 'Guest'].map((label) => ({
  key: label,
  label,
}));

it('renders nothing for an empty list', () => {
  const { container } = render(<TagPopover items={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it('shows all tags without a trigger at the default limit', () => {
  render(<TagPopover items={items.slice(0, 3)} />);
  expect(screen.getByText('Member')).toBeVisible();
  expect(screen.queryByText(/^\+/)).toBeNull();
});

it('shows only hidden tags on hover and keeps the count neutral', async () => {
  render(<TagPopover items={items} maxVisible={2} color="geekblue" />);
  const trigger = screen.getByText('+2');
  expect(trigger).not.toHaveClass('ant-tag-geekblue');
  expect(screen.queryByText('Guest')).toBeNull();
  fireEvent.mouseOver(trigger);
  expect(await screen.findByText('Guest')).toHaveClass('ant-tag-geekblue');
  expect(screen.getByText('Member')).toBeInTheDocument();
  expect(screen.getAllByText('Admin')).toHaveLength(1);
});

it('can show all tags on click', async () => {
  render(
    <TagPopover
      items={items}
      showAllInPopover
      popoverProps={{ trigger: 'click' }}
    />,
  );
  fireEvent.click(screen.getByText('+1'));
  expect(await screen.findByText('Guest')).toBeInTheDocument();
  expect(screen.getAllByText('Admin')).toHaveLength(2);
});

it.each([0, -1])(
  'collapses all tags at limit %i and opens on focus',
  async (maxVisible) => {
    render(<TagPopover items={items} maxVisible={maxVisible} />);
    expect(screen.queryByText('Admin')).toBeNull();
    fireEvent.focus(screen.getByText('+4'));
    expect(await screen.findByText('Admin')).toBeInTheDocument();
  },
);

it('rounds fractional limits down and honors individual colors', () => {
  render(
    <TagPopover
      items={[{ ...items[0], color: 'red' }, ...items.slice(1)]}
      color="blue"
      maxVisible={2.9}
    />,
  );
  expect(screen.getByText('Admin')).toHaveClass('ant-tag-red');
  expect(screen.getByText('Editor')).toHaveClass('ant-tag-blue');
  expect(screen.getByText('+2')).toBeVisible();
});

it('maps role data to visible and collapsed tags', async () => {
  const roles = [
    { roleId: '1', roleName: 'Owner' },
    { roleId: '2', roleName: 'Reader' },
  ];
  render(
    <TagPopover
      items={roles}
      fieldNames={{ key: 'roleId', label: 'roleName' }}
      maxVisible={1}
    />,
  );
  expect(screen.getByText('Owner')).toBeVisible();
  expect(screen.queryByText('Reader')).toBeNull();
  fireEvent.mouseOver(screen.getByText('+1'));
  expect(await screen.findByText('Reader')).toBeInTheDocument();
});

it('maps optional color fields and falls back to the default color', () => {
  render(
    <TagPopover
      items={[
        { id: 1, name: 'Admin', tone: 'purple' },
        { id: 2, name: 'Guest' },
      ]}
      fieldNames={{ key: 'id', label: 'name', color: 'tone' }}
      color="blue"
    />,
  );
  expect(screen.getByText('Admin')).toHaveClass('ant-tag-purple');
  expect(screen.getByText('Guest')).toHaveClass('ant-tag-blue');
});

it('preserves color overrides in the popover', async () => {
  render(
    <TagPopover
      items={[
        { key: 1, label: 'Owner' },
        { key: 2, label: 'Reader', color: 'purple' },
      ]}
      maxVisible={1}
      color="blue"
    />,
  );
  expect(screen.getByText('Owner')).toHaveClass('ant-tag-blue');
  const more = screen.getByText('+1');
  expect(more).not.toHaveClass('ant-tag-blue');
  fireEvent.mouseOver(more);
  expect(await screen.findByText('Reader')).toHaveClass('ant-tag-purple');
});
