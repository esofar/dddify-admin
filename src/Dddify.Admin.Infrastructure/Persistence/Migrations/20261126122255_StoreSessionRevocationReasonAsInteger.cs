using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dddify.Admin.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class StoreSessionRevocationReasonAsInteger : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                ALTER TABLE sys_session RENAME COLUMN revoked_reason TO legacy_revoked_reason;
                ALTER TABLE sys_session ADD COLUMN revoked_reason integer NULL;

                UPDATE sys_session
                SET revoked_reason = CASE legacy_revoked_reason
                    WHEN 'logout' THEN 1
                    WHEN 'logout_all' THEN 2
                    WHEN 'replaced_by_new_login' THEN 3
                    WHEN 'refresh_token_reuse_detected' THEN 4
                    WHEN 'user_disabled' THEN 5
                    WHEN 'user_deleted' THEN 6
                    WHEN 'password_reset' THEN 7
                    ELSE 0
                END
                WHERE legacy_revoked_reason IS NOT NULL;

                -- Preserve the original text of unrecognized historical codes.
                UPDATE sys_session
                SET legacy_revoked_reason = NULL
                WHERE revoked_reason > 0;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                UPDATE sys_session
                SET legacy_revoked_reason = CASE revoked_reason
                    WHEN 0 THEN COALESCE(legacy_revoked_reason, 'unknown')
                    WHEN 1 THEN 'logout'
                    WHEN 2 THEN 'logout_all'
                    WHEN 3 THEN 'replaced_by_new_login'
                    WHEN 4 THEN 'refresh_token_reuse_detected'
                    WHEN 5 THEN 'user_disabled'
                    WHEN 6 THEN 'user_deleted'
                    WHEN 7 THEN 'password_reset'
                    ELSE CAST(revoked_reason AS varchar(100))
                END
                WHERE revoked_reason IS NOT NULL;

                ALTER TABLE sys_session DROP COLUMN revoked_reason;
                ALTER TABLE sys_session RENAME COLUMN legacy_revoked_reason TO revoked_reason;
                """);
        }
    }
}
