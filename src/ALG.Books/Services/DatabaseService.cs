using Microsoft.Data.Sqlite;
using System.IO;
namespace ALG.Books.Services;
public class DatabaseService
{
    private readonly string _dbPath = "ALG-BOOKS-DATA/Database/app.db";
    public DatabaseService()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_dbPath)!);
        using var conn = new SqliteConnection($"Data Source={_dbPath}");
        conn.Open();
        // Tables per spec sections 3,5,6,7,8,9,11,13,17
        conn.Execute(@"
        CREATE TABLE IF NOT EXISTS Books (Id INTEGER PRIMARY KEY AUTOINCREMENT, Title TEXT, Teacher TEXT, Stage TEXT, Grade TEXT, Subject TEXT, Pages INTEGER);
        CREATE TABLE IF NOT EXISTS BookParts (Id INTEGER PRIMARY KEY AUTOINCREMENT, BookId INTEGER, Title TEXT, FromPage INTEGER, ToPage INTEGER, FilePath TEXT);
        CREATE TABLE IF NOT EXISTS Orders (Id INTEGER PRIMARY KEY AUTOINCREMENT, OrderNumber TEXT, StudentName TEXT, Total REAL, Date TEXT);
        CREATE TABLE IF NOT EXISTS Sales (Id INTEGER PRIMARY KEY AUTOINCREMENT, OrderId INTEGER, Amount REAL, Date TEXT);
        CREATE TABLE IF NOT EXISTS Materials (Id INTEGER PRIMARY KEY AUTOINCREMENT, Name TEXT, Stock REAL);
        CREATE TABLE IF NOT EXISTS Settings (Key TEXT PRIMARY KEY, Value TEXT);
        ");
    }
}
public static class SqliteExtensions
{
    public static void Execute(this SqliteConnection conn, string sql) => new SqliteCommand(sql, conn).ExecuteNonQuery();
}
