const mongoose = require('mongoose');
const config = require('./src/config');

(async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    const VisitLog = require('./src/models/VisitLog');
    const LapRecord = require('./src/models/LapRecord');
    const vCount = await VisitLog.countDocuments({});
    const rCount = await LapRecord.countDocuments({});
    const sample = await LapRecord.findOne({}).lean();
    console.log('MONGODB_URI:', config.mongodbUri);
    console.log('VisitLog_count:', vCount);
    console.log('LapRecord_count:', rCount);
    if (sample) {
      console.log('sample_recordId:', String(sample._id));
      console.log('sample_trackId:', String(sample.trackId));
      console.log('sample_carName:', sample.carName);
      console.log('sample_isPublished:', sample.isPublished);
    } else {
      console.log('sample: NONE');
    }
    await mongoose.connection.close();
    process.exit(0);
  } catch (e) {
    console.error('DIAG_ERROR:', e.message);
    process.exit(1);
  }
})();
