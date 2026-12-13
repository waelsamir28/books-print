namespace ALG.Books.Services;
public class PricingEngine
{
    public decimal CalculateCost(int pages, bool duplex, bool color, string binding, decimal wireSmall, decimal wireLarge)
    {
        int sheets = duplex ? (pages + 1) / 2 : pages;
        decimal rate = color ? (duplex ? 5m : 3m) : (duplex ? 1.25m : 0.75m);
        decimal paper = sheets * rate;
        decimal wire = sheets <= 40 ? wireSmall : sheets <= 80 ? wireSmall + 5 : wireLarge;
        return paper + wire + 5; // + cover
    }
}
