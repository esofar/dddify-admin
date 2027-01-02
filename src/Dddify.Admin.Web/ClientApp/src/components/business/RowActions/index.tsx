import { EllipsisOutlined } from '@ant-design/icons';
import { useAccess, useIntl } from '@umijs/max';
import {
  Button,
  Divider,
  Dropdown,
  type MenuProps,
  Space,
  Tooltip,
  theme,
} from 'antd';
import { Fragment, type ReactElement, type ReactNode } from 'react';

type ActionBase = {
  /** 操作在当前行内的唯一标识。 */
  key: string;
  /** 所需权限码。数组匹配任一项，省略时不校验权限。 */
  permission?: string | readonly string[];
  /** 设为 false 时隐藏，可配合 access.hasAll 判断组合权限。 */
  visible?: boolean;
};

export type RowActionItem = ActionBase &
  (
    | {
        /** 自定义行内操作，如抽屉表单的触发器。 */
        render: ReactElement;
      }
    | {
        /** 按钮或菜单项的文字。 */
        label: ReactNode;
        /** 文字前的图标。 */
        icon?: ReactNode;
        /** 是否禁用操作。 */
        disabled?: boolean;
        /** 禁用时的悬停提示。 */
        disabledReason?: ReactNode;
        /** 是否使用危险操作样式。 */
        danger?: boolean;
        /** 是否收纳到下拉菜单。 */
        dropdown?: boolean;
        /** 在此菜单项前添加分割线，首项忽略。 */
        divider?: boolean;
        /** 点击操作时执行的回调。 */
        onClick: () => void;
      }
  );

/** 按权限和业务状态筛选行操作。 */
export default function RowActions({
  items,
}: {
  /** 当前行的操作列表，按配置顺序展示。 */
  items: readonly RowActionItem[];
}) {
  const { token } = theme.useToken();
  const access = useAccess();
  const intl = useIntl();
  const buttons: ReactElement[] = [];
  const menu: MenuProps['items'] = [];

  for (const item of items) {
    const { key, permission } = item;
    if (item.visible === false) continue;
    if (
      permission !== undefined &&
      !(typeof permission === 'string'
        ? access.has(permission)
        : access.hasAny(...permission))
    )
      continue;

    if ('render' in item) {
      buttons.push(<Fragment key={key}>{item.render}</Fragment>);
      continue;
    }

    const { icon, label, disabled, disabledReason, danger, onClick } = item;
    if (item.dropdown) {
      if (item.divider && menu.length) menu.push({ type: 'divider' });
      menu.push({
        key,
        disabled,
        danger,
        onClick: disabled ? undefined : onClick,
        style: { position: 'relative' },
        label: (
          <>
            <Space size={4}>
              {icon}
              {label}
            </Space>
            {disabled && disabledReason && (
              <Tooltip title={disabledReason}>
                <span style={{ position: 'absolute', inset: 0 }} />
              </Tooltip>
            )}
          </>
        ),
      });
      continue;
    }

    const button = (
      <Button
        key={key}
        type="link"
        size="small"
        icon={icon}
        style={{ gap: token.marginXXS }}
        danger={danger}
        disabled={disabled}
        onClick={onClick}
      >
        {label}
      </Button>
    );
    buttons.push(
      disabled && disabledReason ? (
        <Tooltip key={key} title={disabledReason}>
          <span style={{ display: 'inline-flex', cursor: 'not-allowed' }}>
            {button}
          </span>
        </Tooltip>
      ) : (
        button
      ),
    );
  }

  if (!buttons.length && !menu.length) return '-';

  return (
    <Space
      size={0}
      separator={
        <Divider
          orientation="vertical"
          style={{ marginInline: token.marginXXS }}
        />
      }
    >
      {buttons}
      {menu.length > 0 && (
        <Dropdown menu={{ items: menu }} trigger={['hover', 'click']}>
          <Button
            type="text"
            size="small"
            icon={<EllipsisOutlined />}
            aria-label={intl.formatMessage({ id: 'common.button.more' })}
          />
        </Dropdown>
      )}
    </Space>
  );
}
