import { SearchOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import {
  Button,
  Checkbox,
  ConfigProvider,
  Divider,
  Empty,
  Flex,
  Input,
  Tag,
  Tree,
  Typography,
  theme,
} from 'antd';
import { useMemo, useState } from 'react';
import { permissionTypeValueEnum } from '../../permission/data';
import {
  type buildPermissionTree,
  filterPermissionTree,
} from '../permissionTreeUtils';

type PermissionTreeProps = {
  tree: ReturnType<typeof buildPermissionTree>;
  /** 始终包含搜索结果以外的已选权限。 */
  checked: string[];
  disabled: boolean;
  onChange: (ids: string[]) => void;
};

const nodeHeight = 32;

function highlightName(name: string, keyword: string) {
  const start = keyword ? name.toLowerCase().indexOf(keyword) : -1;
  if (start < 0) return name;
  const end = start + keyword.length;
  return (
    <>
      {name.slice(0, start)}
      <mark>{name.slice(start, end)}</mark>
      {name.slice(end)}
    </>
  );
}

export default function PermissionTree({
  tree,
  checked,
  disabled,
  onChange,
}: PermissionTreeProps) {
  const { token } = theme.useToken();
  const intl = useIntl();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string[]>();
  // 搜索期间单独管理展开状态，清空后恢复原视图。
  const [searchExpanded, setSearchExpanded] = useState<string[]>();
  const keyword = search.trim().toLowerCase();
  const { roots, branches } = useMemo(
    () => filterPermissionTree(tree.roots, keyword),
    [tree, keyword],
  );
  const expandedKeys = (keyword ? searchExpanded : expanded) ?? branches;
  const setExpandedKeys = keyword ? setSearchExpanded : setExpanded;
  const allSelected = tree.ids.length > 0 && checked.length === tree.ids.length;
  const placeholder = intl.formatMessage({
    id: 'role.assignPermissions.searchPlaceholder',
  });

  return (
    <Flex vertical gap={token.marginSM} style={{ flex: 1, minHeight: 0 }}>
      <Input
        allowClear
        prefix={
          <SearchOutlined style={{ color: token.colorTextPlaceholder }} />
        }
        aria-label={placeholder}
        placeholder={placeholder}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setSearchExpanded(undefined);
        }}
        onPressEnter={(event) => event.preventDefault()}
      />
      <Flex align="center" gap="small" justify="space-between" wrap>
        <Flex align="center" gap="middle" wrap>
          <Checkbox
            checked={allSelected}
            indeterminate={checked.length > 0 && !allSelected}
            disabled={disabled || !!keyword || !tree.ids.length}
            onChange={(event) => onChange(event.target.checked ? tree.ids : [])}
          >
            <FormattedMessage id="role.toolbar.selectAll" />
          </Checkbox>
          <Typography.Text type="secondary">
            <FormattedMessage
              id="role.toolbar.selectedCount"
              values={{ selected: checked.length, total: tree.ids.length }}
            />
          </Typography.Text>
        </Flex>
        <Button
          type="link"
          size="small"
          disabled={!branches.length}
          onClick={() => setExpandedKeys(expandedKeys.length ? [] : branches)}
        >
          <FormattedMessage
            id={
              expandedKeys.length
                ? 'role.toolbar.collapseAll'
                : 'role.toolbar.expandAll'
            }
          />
        </Button>
      </Flex>
      <Divider style={{ margin: 0 }} />
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {roots.length ? (
          <ConfigProvider
            theme={{ components: { Tree: { titleHeight: nodeHeight } } }}
          >
            <Tree
              key={keyword}
              checkable
              checkStrictly
              styles={{
                item: { marginBottom: 0 },
                itemTitle: { display: 'block', contain: 'inline-size' },
              }}
              showLine
              blockNode
              selectable={false}
              disabled={disabled}
              treeData={roots}
              checkedKeys={checked}
              expandedKeys={expandedKeys}
              onCheck={(_, info) =>
                onChange(
                  tree.toggle(checked, String(info.node.key), info.checked),
                )
              }
              onExpand={(keys) => setExpandedKeys(keys.map(String))}
              titleRender={(node) => {
                const option = permissionTypeValueEnum[node.type];
                return (
                  <Flex
                    align="center"
                    justify="space-between"
                    gap="small"
                    style={{ height: nodeHeight }}
                  >
                    <Typography.Text
                      ellipsis={{ tooltip: node.title }}
                      style={{ minWidth: 0 }}
                    >
                      {highlightName(node.title, keyword)}
                    </Typography.Text>
                    {option && (
                      <Tag
                        color={option.color}
                        variant="filled"
                        style={{ flexShrink: 0, marginInlineEnd: 0 }}
                      >
                        {option.text}
                      </Tag>
                    )}
                  </Flex>
                );
              }}
            />
          </ConfigProvider>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={<FormattedMessage id="role.assignPermissions.empty" />}
          />
        )}
      </div>
    </Flex>
  );
}
