"use client";

import { useTampilApp } from "@/components/providers/TampilProvider";
import { usePracticeFlow } from "@/components/layout/StudentShell";
import { CommunicationTestTab } from "@/components/practice/CommunicationTestTab";

export default function LatihanPage() {
  const { caseStudies, user, isLoadingStudent } = useTampilApp();
  const testFlow = usePracticeFlow();

  return (
    <CommunicationTestTab
      caseStudies={caseStudies}
      selectedCaseId={testFlow.selectedCaseId}
      onSelectCase={testFlow.setSelectedCaseId}
      testStep={testFlow.testStep}
      onChangeTestStep={testFlow.setTestStep}
      isRecording={testFlow.isRecording}
      micReady={testFlow.micReady}
      recordDuration={testFlow.recordDuration}
      reRecordLeft={testFlow.reRecordLeft}
      transcript={testFlow.transcript}
      onChangeTranscript={testFlow.handleChangeTranscript}
      transcriptSource={testFlow.transcriptSource}
      isLoadingStudent={isLoadingStudent}
      audioUrl={testFlow.audioUrl}
      sttStatus={testFlow.sttStatus}
      sttError={testFlow.sttError}
      isSubmittingTest={testFlow.isSubmittingTest}
      submitError={testFlow.submitError}
      calculatedResult={testFlow.calculatedResult}
      showAiFeedback={testFlow.showAiFeedback}
      user={user}
      waveBarsRef={testFlow.waveBarsRef}
      onStartRecording={testFlow.startRecording}
      onStopRecording={testFlow.stopRecording}
      onRetake={testFlow.handleRetake}
      onSubmitAnalysis={testFlow.submitTestForAnalysis}
      onRetryTranscribe={testFlow.retryTranscribe}
      onOpenAiFeedback={testFlow.handleOpenAiFeedback}
      onFinishAndReset={testFlow.handleFinishAndReset}
    />
  );
}
