import java.util.*;
import java.util.stream.*;

public class Fiume {
    public static void main(String[] args) {
        // 1) Stream monouso: la seconda domanda viene rifiutata a runtime.
        var s = Stream.of(1, 2, 3).filter(n -> n > 1);
        System.out.println(s.count());
        try {
            System.out.println(s.count());
        } catch (IllegalStateException e) {
            System.out.println("IllegalStateException: " + e.getMessage());
        }
        // 2) La sorgente cambia prima del terminale: late-binding su ArrayList.
        var list = new ArrayList<>(List.of(1, 2, 3));
        var q = list.stream().filter(n -> n > 1);
        list.add(4);
        System.out.println(q.count());
        // 3) Il vuoto: allMatch su flusso vuoto.
        System.out.println(Stream.<Integer>empty().allMatch(n -> false));
        System.out.println(Stream.<Integer>empty().anyMatch(n -> true));
    }
}
