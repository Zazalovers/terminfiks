using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ReklamFiks.Api.Migrations
{
    /// <inheritdoc />
    public partial class PackLastOpenedAt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "LastOpenedAt",
                table: "Packs",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastOpenedAt",
                table: "Packs");
        }
    }
}
