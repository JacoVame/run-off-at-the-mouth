builder.Host.UseDefaultServiceProvider(o =>
{
    o.ValidateScopes  = true; // anche in produzione
    o.ValidateOnBuild = true; // l'errore all'avvio, non alla prima richiesta
});
