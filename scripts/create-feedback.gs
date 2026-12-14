// Run once in Google Apps Script under the account that should own the form.
// Only the public prefilled responder link is printed. No response is submitted.
function createFeedback() {
  const settings = PropertiesService.getScriptProperties();
  const existing = settings.getProperty('feedbackLink');
  if (existing) {
    console.log(existing);
    return;
  }
  const form = FormApp.create('Tile & Tally feedback');
  form.setDescription('What worked well? What could we improve? Please leave out player names, private links and game records.')
    .setCollectEmail(false)
    .setLimitOneResponsePerUser(false)
    .setPublishingSummary(false)
    .setConfirmationMessage('Thank you for helping improve Tile & Tally!');
  form.addScaleItem().setTitle('How would you rate the app?')
    .setBounds(1,5).setLabels('Poor','Excellent');
  form.addMultipleChoiceItem().setTitle('What would you like to share?')
    .setChoiceValues(['Report a problem','Suggest a feature','Suggest an improvement','General feedback']);
  form.addParagraphTextItem().setTitle('What would you like us to know?').setRequired(true);
  form.addTextItem().setTitle('Email for a reply (optional)')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  const release = form.addTextItem().setTitle('App edition and version')
    .setHelpText('Filled in by Tile & Tally.');
  if (form.supportsAdvancedResponderPermissions()) form.setPublished(true);
  form.setAcceptingResponses(true);
  const link = form.createResponse().withItemResponse(release.createResponse('APP_VERSION')).toPrefilledUrl();
  settings.setProperty('feedbackLink',link);
  console.log(link);
}
