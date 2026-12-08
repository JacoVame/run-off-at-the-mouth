// Esegui con: dotnet run  (progetto console .NET 8 o successivo)
// NON eseguito nell'ambiente di redazione (nessun SDK .NET disponibile): da lanciare in locale.
var numbers = new List<int> { 1, 2, 3 };
var query = numbers.Where(n => n > 1);
Console.WriteLine(query.Count()); // atteso: 2
numbers.Add(4);
Console.WriteLine(query.Count()); // atteso: 3

IEnumerable<int> Fiume()
{
    Console.WriteLine("parto");
    yield return 1;
    Console.WriteLine("riparto");
    yield return 2;
}
var f = Fiume();                 // atteso: nessuna stampa
foreach (var x in f) Console.WriteLine(x);   // parto, 1, riparto, 2
foreach (var x in f) Console.WriteLine(x);   // parto, 1, riparto, 2 (di nuovo)

Console.WriteLine(Enumerable.Empty<int>().All(n => false)); // atteso: True
Console.WriteLine(Enumerable.Empty<int>().Any(n => true));  // atteso: False
