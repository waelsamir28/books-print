using System.Text.Json;
using System.IO;
namespace ALG.Books.Services;
public class SettingsService
{
    private readonly string _path = "ALG-BOOKS-DATA/Config/settings.json";
    public Settings Load() => File.Exists(_path) ? JsonSerializer.Deserialize<Settings>(File.ReadAllText(_path))! : new Settings();
    public void Save(Settings s) { Directory.CreateDirectory(Path.GetDirectoryName(_path)!); File.WriteAllText(_path, JsonSerializer.Serialize(s)); }
}
public class Settings { public string Theme = "Dark"; public string LibraryName = "ALG-BOOKS"; public string Phone = "01222355769"; }
