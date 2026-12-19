// Local-only OCR. Read image bytes from stdin, return lines in visual order.
#import <Foundation/Foundation.h>
#import <Vision/Vision.h>
#import <ImageIO/ImageIO.h>
int main(void) {
 @autoreleasepool {
  NSData *data=[[NSFileHandle fileHandleWithStandardInput] readDataToEndOfFile];
  CGImageSourceRef src=CGImageSourceCreateWithData((__bridge CFDataRef)data,NULL);
  if(!src)return 2;
  NSDictionary *opts=@{(__bridge NSString*)kCGImageSourceCreateThumbnailFromImageAlways:@YES,
   (__bridge NSString*)kCGImageSourceCreateThumbnailWithTransform:@YES,
   (__bridge NSString*)kCGImageSourceThumbnailMaxPixelSize:@5000};
  CGImageRef pic=CGImageSourceCreateThumbnailAtIndex(src,0,(__bridge CFDictionaryRef)opts);
  CFRelease(src);
  if(!pic)return 3;
  VNRecognizeTextRequest *req=[[VNRecognizeTextRequest alloc] init];
  req.recognitionLevel=VNRequestTextRecognitionLevelAccurate;
  req.recognitionLanguages=@[@"zh-Hans",@"en-US"];
  req.usesLanguageCorrection=NO;
  VNImageRequestHandler *handler=[[VNImageRequestHandler alloc] initWithCGImage:pic options:@{}];
  CGImageRelease(pic);
  NSError *err=nil;
  if(![handler performRequests:@[req] error:&err])return 4;
  NSMutableArray *out=[NSMutableArray array];
  for(VNRecognizedTextObservation *obs in req.results){
   VNRecognizedText *candidate=[[obs topCandidates:1] firstObject];
   CGRect r=obs.boundingBox;
   if(candidate.string.length)[out addObject:@{@"t":candidate.string,@"x":@(r.origin.x),@"y":@(1-CGRectGetMidY(r)),@"h":@(r.size.height)}];
  }
  [[NSFileHandle fileHandleWithStandardOutput] writeData:[NSJSONSerialization dataWithJSONObject:out options:0 error:&err]];
  return err?5:0;
 }
}
