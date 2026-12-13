using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using System.Collections.ObjectModel;

namespace ALG.Books.ViewModels;
public partial class MainViewModel : ObservableObject
{
    [ObservableProperty] private string appTitle = "ALG-BOOKS";
    [ObservableProperty] private bool isDarkTheme = true;
    [ObservableProperty] private bool isSidebarCollapsed = false;
    [ObservableProperty] private ObservableCollection<string> menuItems = new();

    public MainViewModel()
    {
        MenuItems = new ObservableCollection<string>
        {
            "لوحة التحكم","مكتبة الكتب","المراحل التعليمية","الصفوف الدراسية",
            "المواد","المدرسون","تقسيم PDF","سلة الطلبات","مركز الطباعة",
            "الطلبات","المبيعات والفواتير","المخزون والخامات","التقارير",
            "المفضلة","الإعدادات"
        };
    }

    [RelayCommand]
    private void ToggleTheme() => IsDarkTheme = !IsDarkTheme;
}
