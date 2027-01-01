import { FormattedMessage } from '@umijs/max';

/** 字典及字典项的操作权限码。 */
export const LOOKUP_PERMISSIONS = {
  create: 'system:lookup:create',
  update: 'system:lookup:update',
  delete: 'system:lookup:delete',
  createItem: 'system:lookup:item:create',
  updateItem: 'system:lookup:item:update',
  enableItem: 'system:lookup:item:enable',
  disableItem: 'system:lookup:item:disable',
  deleteItem: 'system:lookup:item:delete',
} as const;

/** 字典项启用状态及徽标样式。 */
export const lookupItemStatusValueEnum = {
  true: {
    text: (
      <FormattedMessage id="common.button.enable" defaultMessage="Enable" />
    ),
    status: 'Success',
  },
  false: {
    text: (
      <FormattedMessage id="common.button.disable" defaultMessage="Disable" />
    ),
    status: 'Error',
  },
} as const;

/** 字典项是否为系统预设。 */
export const yesOrNoValueEnum = {
  true: {
    text: <FormattedMessage id="common.label.yes" defaultMessage="Yes" />,
    status: 'Success',
  },
  false: {
    text: <FormattedMessage id="common.label.no" defaultMessage="No" />,
    status: 'Error',
  },
} as const;

/** 字典项可选的标签颜色。 */
export const tagColors = [
  'processing',
  'success',
  'error',
  'warning',
  'magenta',
  'red',
  'volcano',
  'orange',
  'gold',
  'lime',
  'green',
  'cyan',
  'blue',
  'geekblue',
  'purple',
] as const;
