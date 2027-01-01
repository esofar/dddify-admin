import { FormattedMessage } from '@umijs/max';

/** 公告管理权限码。 */
export const ANNOUNCEMENT_PERMISSIONS = {
  create: 'system:announcement:create',
  update: 'system:announcement:update',
  delete: 'system:announcement:delete',
  publish: 'system:announcement:publish',
  withdraw: 'system:announcement:withdraw',
} as const;

/** 公告状态，决定可用的行操作。 */
export const ANNOUNCEMENT_STATUS = {
  Draft: 'Draft',
  Published: 'Published',
  Withdrawn: 'Withdrawn',
} as const;

/** 公告接收范围，决定表单中的接收对象选项。 */
export const ANNOUNCEMENT_AUDIENCE_TYPE = {
  AllUsers: 'AllUsers',
  Departments: 'Departments',
  Roles: 'Roles',
  SpecificUsers: 'SpecificUsers',
} as const;

/** 公告状态文案及徽标样式。 */
export const announcementStatusValueEnum = {
  [ANNOUNCEMENT_STATUS.Draft]: {
    text: <FormattedMessage id="announcement.status.draft" />,
    status: 'Default',
  },
  [ANNOUNCEMENT_STATUS.Published]: {
    text: <FormattedMessage id="announcement.status.published" />,
    status: 'Success',
  },
  [ANNOUNCEMENT_STATUS.Withdrawn]: {
    text: <FormattedMessage id="announcement.status.withdrawn" />,
    status: 'Warning',
  },
} as const;

/** 列表、详情和表单共用的接收范围选项。 */
export const announcementAudienceValueEnum = {
  [ANNOUNCEMENT_AUDIENCE_TYPE.AllUsers]: {
    text: <FormattedMessage id="announcement.audience.allUsers" />,
  },
  [ANNOUNCEMENT_AUDIENCE_TYPE.Departments]: {
    text: <FormattedMessage id="announcement.audience.departments" />,
  },
  [ANNOUNCEMENT_AUDIENCE_TYPE.Roles]: {
    text: <FormattedMessage id="announcement.audience.roles" />,
  },
  [ANNOUNCEMENT_AUDIENCE_TYPE.SpecificUsers]: {
    text: <FormattedMessage id="announcement.audience.specificUsers" />,
  },
} as const;

/** 按角色 ID 生成公告接收角色选项。 */
export function toRoleValueEnum(roles?: API.RoleListDto[] | null) {
  return Object.fromEntries(
    (roles ?? []).map(({ id, name }) => [id, { text: name }] as const),
  );
}
