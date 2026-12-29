using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BoardGameTracker.Core.Datastore.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class AddExpansionDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "Expansions",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxPlayTime",
                table: "Expansions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxPlayers",
                table: "Expansions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MinAge",
                table: "Expansions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MinPlayTime",
                table: "Expansions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MinPlayers",
                table: "Expansions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Rating",
                table: "Expansions",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Weight",
                table: "Expansions",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "YearPublished",
                table: "Expansions",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Description",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "MaxPlayTime",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "MaxPlayers",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "MinAge",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "MinPlayTime",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "MinPlayers",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "Rating",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "Weight",
                table: "Expansions");

            migrationBuilder.DropColumn(
                name: "YearPublished",
                table: "Expansions");
        }
    }
}
