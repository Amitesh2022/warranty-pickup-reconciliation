package demo.desk;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import java.time.LocalDate;
@SpringBootApplication
public class DeskApplication {
 public static void main(String[] args) { SpringApplication.run(DeskApplication.class,args); }
 @Bean CommandLineRunner seed(DeskRepository repo) {
  return args -> { if (repo.all().isEmpty()) {
  repo.insert("1",new DeskRecord.Input("Station radio return","Counter returns","Repair counter","Awaiting pickup","PICK-17",LocalDate.now().plusDays(2),"Check the open follow-up with the assigned team.",1,3));
  repo.insert("2",new DeskRecord.Input("Partner desk coffee maker","Partner desk","Partner store","Matching","PICK-18",LocalDate.now().plusDays(6),"Compare the current result against the approved sample.",2,4));
  repo.insert("3",new DeskRecord.Input("Accessory pack collection","Carrier coordinator","Carrier desk","Collected","PICK-19",LocalDate.now().plusDays(10),"The reviewer completed all planned checks and recorded the outcome.",3,3));
  repo.insert("4",new DeskRecord.Input("North counter headset","Counter returns","Repair counter","Awaiting pickup","PICK-21",LocalDate.now().plusDays(14),"Recheck the outstanding item when the team is available.",1,2));
  repo.insert("5",new DeskRecord.Input("Market desk speaker","Partner desk","Partner store","Matching","PICK-22",LocalDate.now().plusDays(18),"Review the remaining gap before closeout.",2,3));
  repo.insert("6",new DeskRecord.Input("Workshop tablet pickup","Carrier coordinator","Carrier desk","Collected","PICK-23",LocalDate.now().plusDays(22),"The team confirmed the result and recorded the handoff.",4,4));
  }};
 }
}
