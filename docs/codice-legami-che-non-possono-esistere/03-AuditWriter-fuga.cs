public sealed class AuditWriter(AppDbContext db) // registrato transient
{
    public void WriteLater(AuditEntry entry) =>
        _ = Task.Run(async () =>
        {
            db.Audit.Add(entry);          // lo scope potrebbe essere già chiuso
            await db.SaveChangesAsync();  // ObjectDisposedException, a volte
        });
}
