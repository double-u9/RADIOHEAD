import com.doubleu9.radiohead.core.LocalSite;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import org.json.JSONArray;
import org.json.JSONObject;

/** The app without Android, so its tests run on any computer: folder, assets. */
public class Main {
  public static void main(String[] args) throws Exception {
    LocalSite site = new LocalSite(new File(args[0]), 2, new LocalSite.Phone() {
      @Override public void onMedia(JSONObject media) {
        System.out.println("media " + media);
      }

      @Override public void onSaving(int waiting, String title) {
        System.out.println("saving " + waiting + " " + title);
      }

      @Override public InputStream asset(String name) throws IOException {
        return new FileInputStream(new File(args[1], name));
      }

      @Override public void choose(boolean folder) {
        System.out.println("choose " + folder);
      }

      @Override public FileInputStream open(String id) throws IOException {
        return new FileInputStream(id);
      }
    });
    site.start();
    System.out.println("ready " + site.url() + " " + site.cookie().split(";")[0]);
    // Each line is a list of chosen files, as Android would describe them
    BufferedReader lines = new BufferedReader(new InputStreamReader(System.in));
    for (String line; (line = lines.readLine()) != null; ) site.addOwn(new JSONArray(line));
  }
}
