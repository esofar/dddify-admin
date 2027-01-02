using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dddify.Admin.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AlignPermissionDisplayNames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-708b-997a-1311dfba482b"),
                column: "name",
                value: "添加用户");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-74c0-9a62-49ca0cbfe12b"),
                column: "name",
                value: "添加角色");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-75ee-b48c-205c452262bb"),
                column: "name",
                value: "分配权限");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7687-b31a-46586630b624"),
                column: "name",
                value: "添加权限");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7858-b328-feb7c02db5c7"),
                column: "name",
                value: "添加部门");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7ae3-a345-b896e6392195"),
                column: "name",
                value: "添加字典");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7c77-9c92-be1b4413c498"),
                column: "name",
                value: "添加选项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7cf9-a242-88bd19882f78"),
                column: "name",
                value: "编辑选项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7d29-ab3e-aab3d1c996df"),
                column: "name",
                value: "禁用选项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a075c-8b2e-7f8d-a678-95c158f2fc6d"),
                column: "name",
                value: "启用选项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a48f8-d4c7-7049-bb57-15e38c00f979"),
                column: "name",
                value: "删除选项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a9f3a-6615-7c6d-a0fb-350d77272465"),
                column: "name",
                value: "添加公告");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-708b-997a-1311dfba482b"),
                column: "name",
                value: "新增用户");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-74c0-9a62-49ca0cbfe12b"),
                column: "name",
                value: "新增角色");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-75ee-b48c-205c452262bb"),
                column: "name",
                value: "权限配置");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7687-b31a-46586630b624"),
                column: "name",
                value: "新增权限");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7858-b328-feb7c02db5c7"),
                column: "name",
                value: "新增部门");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7ae3-a345-b896e6392195"),
                column: "name",
                value: "新增字典");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7c77-9c92-be1b4413c498"),
                column: "name",
                value: "新增字典项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7cf9-a242-88bd19882f78"),
                column: "name",
                value: "修改字典项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("01979d24-ea82-7d29-ab3e-aab3d1c996df"),
                column: "name",
                value: "禁用字典项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a075c-8b2e-7f8d-a678-95c158f2fc6d"),
                column: "name",
                value: "启用字典项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a48f8-d4c7-7049-bb57-15e38c00f979"),
                column: "name",
                value: "删除字典项");

            migrationBuilder.UpdateData(
                table: "sys_permission",
                keyColumn: "id",
                keyValue: new Guid("019a9f3a-6615-7c6d-a0fb-350d77272465"),
                column: "name",
                value: "新增公告");
        }
    }
}
