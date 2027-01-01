import {
  Flex,
  Popover,
  type PopoverProps,
  Tag,
  type TagProps,
  theme,
} from 'antd';
import type { Key, ReactNode } from 'react';

export type TagPopoverItem = {
  /** 标签唯一标识。 */
  key: Key;
  /** 标签内容。 */
  label: ReactNode;
  /** 覆盖组件的默认标签颜色。 */
  color?: TagProps['color'];
};

/** 仅允许值类型匹配的字段名。 */
type FieldOfType<T, V> = {
  [K in keyof T]-?: T[K] extends V ? K : never;
}[keyof T];

export type TagPopoverFieldNames<T> = {
  key: FieldOfType<T, Key>;
  label: FieldOfType<T, ReactNode>;
  color?: FieldOfType<T, TagProps['color']>;
};

export type TagPopoverProps<T = TagPopoverItem> = {
  /** 默认展示 3 个，设为 0 时全部收起。 */
  maxVisible?: number;
  /** 默认标签颜色。 */
  color?: TagProps['color'];
  /** 弹层默认只展示收起的标签，设为 true 时展示全部。 */
  showAllInPopover?: boolean;
  /** 自定义弹层位置、触发方式和样式。 */
  popoverProps?: Omit<PopoverProps, 'content' | 'children'>;
} & (
  | { items: readonly TagPopoverItem[]; fieldNames?: never }
  | {
      /** 按展示顺序排列的业务数据。 */
      items: readonly T[];
      /** 指定标签标识、内容和可选颜色对应的字段名。 */
      fieldNames: TagPopoverFieldNames<T>;
    }
);

/** 超出展示数量的标签通过 +N 展开。 */
export default function TagPopover<T = TagPopoverItem>({
  items: source,
  fieldNames,
  maxVisible = 3,
  color,
  showAllInPopover = false,
  popoverProps,
}: TagPopoverProps<T>) {
  const { token } = theme.useToken();
  if (!source.length) return null;

  const items = fieldNames
    ? source.map(
        (item): TagPopoverItem => ({
          key: item[fieldNames.key] as Key,
          label: item[fieldNames.label] as ReactNode,
          color:
            fieldNames.color === undefined
              ? undefined
              : (item[fieldNames.color] as TagProps['color']),
        }),
      )
    : source;
  const limit = Math.max(0, Math.floor(maxVisible));
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);

  const renderTag = (item: TagPopoverItem) => (
    <Tag
      key={item.key}
      color={item.color ?? color}
      variant="filled"
      style={{ marginInlineEnd: 0 }}
    >
      {item.label}
    </Tag>
  );

  return (
    <Flex gap={token.marginXXS} wrap align="center">
      {visible.map(renderTag)}
      {hidden.length > 0 && (
        <Popover
          placement="topLeft"
          trigger={['hover', 'focus']}
          styles={{ content: { maxWidth: 260 } }}
          {...popoverProps}
          content={
            <Flex gap={token.marginXXS} wrap>
              {(showAllInPopover ? items : hidden).map(renderTag)}
            </Flex>
          }
        >
          <Tag
            variant="filled"
            tabIndex={0}
            style={{
              cursor: 'pointer',
              marginInlineEnd: 0,
              color: token.colorTextSecondary,
              backgroundColor: token.colorFillSecondary,
            }}
          >
            +{hidden.length}
          </Tag>
        </Popover>
      )}
    </Flex>
  );
}
