4.2.1 Unit Testing  
The decentralized voting system has undergone comprehensive unit testing to verify the functionality of individual components and smart contract methods. The smart contract functions such as candidate addition, voter registration, vote casting, tie-breaking, and election state transitions have been tested using JavaScript test scripts in the Hardhat framework. React components and hooks have been unit tested to ensure correct rendering, state management, and contract interaction logic. Mocking and stubbing techniques were used to isolate components and simulate blockchain responses.

4.2.2 Functional Testing  
Functional testing was performed to validate the system against the specified requirements. This includes verifying the end-to-end flow of election creation, voter registration, voting process, tie resolution, and result display. The system was tested on a local Ganache blockchain to ensure contract deployment and transactions behave as expected. The frontend was tested to confirm that user actions trigger the correct contract calls and UI updates, ensuring compliance with business rules.

4.2.3 Usability Testing  
Usability testing involved real users interacting with the application to assess ease of use, clarity of instructions, and overall user experience. Feedback was collected on the admin panel for managing candidates and voters, the voter panel for casting votes, and the results page for viewing election outcomes. Improvements were made to button states, error messages, and visual feedback to enhance user confidence and reduce errors during voting.

4.2.4 Acceptance Testing  
Acceptance testing was conducted to verify that the system meets all acceptance criteria defined by stakeholders. This included validating that only registered voters can vote, the admin can manage elections properly, tie-breaking mechanisms function correctly, and the system handles edge cases such as multiple ties and runoff elections. The system was tested in a realistic environment with multiple users to ensure readiness for deployment.

4.2.5 Visual (Live) Testing  
Visual testing was performed to ensure the application renders correctly across different devices and screen sizes. The UI components were checked for layout consistency, responsiveness, and adherence to design specifications. Live testing included verifying real-time updates of election status and results, ensuring smooth transitions and no visual glitches during user interactions.
