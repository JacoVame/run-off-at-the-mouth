import java.util.*;
import java.util.concurrent.*;

public class Idem {
    static int creati; // ordini creati

    public static void main(String[] a) throws Exception {
        // 1) Insieme: stato idempotente, valore di ritorno no.
        Set<Integer> s = new HashSet<>();
        System.out.println(s.add(1) + " " + s.add(1) + " size=" + s.size());

        // 2) check-then-act: due richieste "contemporanee" con la stessa chiave.
        Map<String,String> ordini = new HashMap<>();
        CountDownLatch via = new CountDownLatch(1);
        Runnable r = () -> {
            try {
                via.await();
                if (!ordini.containsKey("k1")) {      // check
                    Thread.sleep(50);                  // la rete, il disco, il tempo
                    synchronized (Idem.class) { creati++; }
                    ordini.put("k1", "ordine");        // act
                }
            } catch (InterruptedException e) {}
        };
        Thread t1 = new Thread(r), t2 = new Thread(r);
        t1.start(); t2.start(); via.countDown(); t1.join(); t2.join();
        System.out.println("check-then-act: ordini creati = " + creati);

        // 3) atomico: putIfAbsent su ConcurrentHashMap.
        creati = 0;
        ConcurrentHashMap<String,String> c = new ConcurrentHashMap<>();
        CountDownLatch via2 = new CountDownLatch(1);
        Runnable r2 = () -> {
            try {
                via2.await();
                if (c.putIfAbsent("k1", "ordine") == null) { synchronized (Idem.class) { creati++; } }
            } catch (InterruptedException e) {}
        };
        Thread u1 = new Thread(r2), u2 = new Thread(r2);
        u1.start(); u2.start(); via2.countDown(); u1.join(); u2.join();
        System.out.println("putIfAbsent: ordini creati = " + creati);
    }
}
