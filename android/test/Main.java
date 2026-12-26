import com.doubleu9.radiohead.core.LocalSite;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONObject;

/** The app without Android, so its tests run on any computer: folder, assets. */
public class Main {
  public static void main(String[] args) throws Exception {
    LocalSite site = new LocalSite(new File(args[0]), 1, new LocalSite.Phone() {
      @Override public void onMedia(JSONObject media) {
        System.out.println("media " + media);
      }

      @Override public void onSaving(int waiting, String title) {
        System.out.println("saving " + waiting + " " + title);
      }

      @Override public InputStream asset(String name) throws IOException {
        return new FileInputStream(new File(args[1], name));
      }
    });
    site.start();
    System.out.println("ready " + site.url() + " " + site.cookie().split(";")[0]);
    Thread.currentThread().join();
  }
}
