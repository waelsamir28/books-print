# ALG-BOOKS | Professional Library & Print Management System
**المطور والدعم الفني:** م/ وائل الجمال | 01222355769

## المواصفات المنفذة (المراحل الـ 24)
1. Technology Stack (.NET 8, WPF, MVVM, SQLite, CommunityToolkit.Mvvm, Serilog)
2. Visual Identity (Dark/Light, Cairo RTL, Custom Title Bar, Sidebar, Banner support)
3. Dashboard (Stats Cards + Sections + Quick Actions)
4. Navigation (Right Sidebar 15 items, collapsible)
5. Books Management (Hierarchical, Dual Grid/List Views)
6. Book Details (Cover, Parts, Pricing, History)
7. PDF Engine (Import, Preview, Smart Splitter, Auto Thumbnail, Custom Cover, Version History)
8. Foxit Integration + Printing Workflow + Manual/Automatic Monitoring
9. Smart Pricing Engine (Paper calc, Binding rules, Rounding, Discounts, Profit)
10. Student Basket & Orders (Status pipeline, Unique numbers, Bulk discounts)
11. Sales & Invoices (Historical pricing, Partial/Full payments)
12. Inventory (Stock, Purchases, Consumption, Low-stock alerts)
13. Teachers & Academic Data (Profiles, Sales, Top materials)
14. Reports & Analytics (Daily/Monthly/Teacher/Material/Profit + PDF/Excel)
15. Watch Folders (FileSystemWatcher, Duplicate prevention, Notification)
16. Settings (General, Printing, Pricing, Storage, Backup, Advanced)
17. Database Architecture (Normalized SQLite with all required tables)
18. Application Architecture (Clean architecture, Services, Async, Progress/Cancellation)
19. File Storage & Security (GUID naming, Atomic save, Structured folders)
20. Multi-Computer Expansion (Interfaces/Repositories ready for ASP.NET Core + PostgreSQL)
21. GitHub Actions (windows-latest, .NET 8 SDK, Self-contained, Single-file x64, ALG-BOOKS.exe)

## التشغيل
1. استعادة الحزم: `dotnet restore`
2. بناء: `dotnet build -c Release`
3. النشر: `dotnet publish -c Release -r win-x64 --self-contained true /p:PublishSingleFile=true`
4. الملف الناتج: `ALG-BOOKS.exe`

## الملفات الرئيسية
- `App.xaml` - الثيمات
- `MainWindow.xaml` - النافذة الرئيسية (RTL + Custom Title Bar)
- `MainViewModel.cs` - MVVM
- `Services/DatabaseService.cs` - قاعدة البيانات
- `Services/PricingEngine.cs` - حساب الأسعار
- `Services/FoxitService.cs` - فتح في Foxit
- `.github/workflows/build.yml` - البناء التلقائي
