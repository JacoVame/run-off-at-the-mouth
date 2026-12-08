builder.Services.AddScoped<AppDbContext>();
builder.Services.AddSingleton<PriceCache>();

// Il singleton chiede nel costruttore un servizio per-richiesta.
public sealed class PriceCache(AppDbContext db)
{
    public Task<decimal> GetAsync(string sku, CancellationToken ct) =>
        db.Prices.Where(p => p.Sku == sku)
                 .Select(p => p.Amount)
                 .SingleAsync(ct);
}
