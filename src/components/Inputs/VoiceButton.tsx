// // =============================================
// // Компонент: VoiceButton
// // Путь: src/components/Inputs/VoiceButton.tsx
// // Назначение: Кнопка записи голоса
// // =============================================

// import { useState } from 'react';
// import { readFile, writeFile, BaseDirectory } from '@tauri-apps/plugin-fs';

// import { startRecording, stopRecording } from "tauri-plugin-audio-recorder-api";
// import { api } from '../../api/endpoints';

// // interface VoiceButtonProps {
// //   disabled?: boolean;
// // }
// interface VoiceButtonProps {
//   onRecordingComplete?: (audioBlob: Blob) => void;  // вызывается, когда запись готова. Передает Blob с аудио
//   onRecordingStateChange?: (isRecording: boolean) => void;  // сообщает родителю о начале/конце записи
//   disabled?: boolean;
// }
// // onRecordingComplete, onRecordingStateChange, 
// const VoiceButton = ({ disabled = false }: VoiceButtonProps) => {
//   const [isRecording, setIsRecording] = useState(false);
//   //const mediaRecorderRef = useRef<MediaRecorder | null>(null);
//   //const chunksRef = useRef<Blob[]>(([]));

//   // Начать запись голоса
//   const mystartRecording = async () => {

//     //alert("start")

//     await startRecording({
//       outputPath: "ivan", // without extension
//       quality: "medium", // "low" | "medium" | "high"
//       maxDuration: 300, // max 5 minutes (0 = unlimited)
//     });
//     setIsRecording(true);

//   };

//   // Остановить запись голоса
//   const mystopRecording = async () => {

//     //alert("stop")

//     const result = await stopRecording();
//     console.log(`Recorded ${result.durationMs}ms to ${result.filePath}`);
//     console.log(`File size: ${result.fileSize} bytes`);
//     console.log(
//       `Sample rate: ${result.sampleRate}Hz, Channels: ${result.channels}`
//     );
//     //alert(result.filePath)
//     // setIsRecording(true);

//     if (false) {
//       try {

//         const cleanPath = result.filePath.replace('file://', '');
//         const data = await readFile(cleanPath);

//         const fileName = `voice_${Date.now()}.m4a`;
//         await writeFile(fileName, data, {
//           baseDir: BaseDirectory.Download
//         });

//         alert(`Аудио перенесено в ${BaseDirectory.Download}`);

//       } catch (err) {
//         alert("Path: " + result.filePath + " | Err: " + JSON.stringify(err));
//       }
//     }

//     const data = await readFile(result.filePath);
//     const blob = new Blob([data], { type: 'audio/wav' });
//     const response = await api.processVoice(blob);
//     // const result = response

//     // const formData = new FormData();
//     // formData.append('file', blob);
//     // const response = await fetch(`http://localhost:8000/${}`, {
//     //   method: 'POST',
//     //   body: formData
//     // });
//     // let text = await response.text();
//     setIsRecording(false);
//     alert(response);
    

//   };

//   return (
//     <button
//       type="button"
//       onClick={isRecording == false ? mystartRecording : mystopRecording}
//       disabled={disabled}
//       className={`p-3 rounded-lg transition-colors ${isRecording
//           ? 'bg-red-500 text-white animate-pulse'
//           : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
//         } disabled:opacity-50 disabled:cursor-not-allowed`}
//       title={isRecording ? 'Остановить запись' : 'Записать голос'}
//     >
//       <i className={`fas fa-${isRecording ? 'stop' : 'microphone'} text-xl`}></i>
//     </button>
//   );
// };

// export default VoiceButton;

// =============================================
// Компонент: VoiceButton (Tauri-версия)
// Путь: src/components/Inputs/VoiceButton.tsx
// Назначение: Кнопка записи голоса через нативный микрофон (Tauri)
// =============================================
// Отличия от браузерной версии:
// - Использует Tauri-плагин для записи через нативный микрофон
// - Запись сохраняется во временный файл на диске
// - После остановки файл читается и превращается в Blob
// - Сам ничего не отправляет на сервер (только отдает Blob родителю)
// =============================================

import { useRef, useState } from 'react';
import { readFile } from '@tauri-apps/plugin-fs';
import { startRecording, stopRecording } from "tauri-plugin-audio-recorder-api";

interface VoiceButtonProps {
  onRecordingComplete?: (audioBlob: Blob) => void;  // вызывается, когда запись готова. Передает Blob с аудио
  onRecordingStateChange?: (isRecording: boolean) => void;  // сообщает родителю о начале/конце записи
  disabled?: boolean;
}

const VoiceButton = ({ 
  onRecordingComplete, 
  onRecordingStateChange, 
  disabled = false 
}: VoiceButtonProps) => {
  
  // Состояние: идет запись или нет? Влияет на внешний вид кнопки
  // ✅ исправлено: начинаем с false (записи нет)
  const [isRecording, setIsRecording] = useState(false);
  const recordingFilePathRef = useRef<string | null>(null);

  // =============================================
  // Функция: начать запись
  // =============================================
  const handleStartRecording = async () => {
    // Генерируем уникальное имя файла, чтобы случайно не перезаписать предыдущую запись
    const fileName = `recording_${Date.now()}`;
    
    try {
      // Вызываем плагин Tauri для начала записи
      // Плагин сам создаст файл на диске (во временную папку приложения)
      await startRecording({
        outputPath: fileName,      // имя файла без расширения (плагин сам добавит .wav)
        quality: "medium",         // качество записи: "low", "medium", "high"
        maxDuration: 300,          // максимальная длительность в секундах (300 сек = 5 минут, 0 = без ограничений)
      });
      
      // Плагин сохранит файл как fileName.wav, но точный путь мы узнаем только при остановке
      recordingFilePathRef.current = fileName;
      
      // ✅ исправлено: 
      setIsRecording(true);
      onRecordingStateChange?.(true);
      
    } catch (err) {
      // Обрабатываем ошибки: пользователь запретил доступ, нет микрофона, проблема с правами и т.д.
      console.error('Ошибка при начале записи:', err);
      
      // Показываем понятное сообщение пользователю
      if (err instanceof Error) {
        if (err.message.includes('permission') || err.message.includes('denied')) {
          alert('Нет доступа к микрофону. Пожалуйста, разрешите доступ в настройках.');
        } else if (err.message.includes('not found')) {
          alert('Микрофон не обнаружен. Проверьте подключение микрофона.');
        } else {
          alert(`Не удалось начать запись: ${err.message}`);
        }
      } else {
        alert('Не удалось начать запись. Попробуйте еще раз.');
      }
      
      // Убеждаемся, что состояние корректное
      setIsRecording(false);
      onRecordingStateChange?.(false);
      recordingFilePathRef.current = null;
    }
  };

  // =============================================
  // Функция: остановить запись и передать Blob родителю
  // =============================================
  const handleStopRecording = async () => {
    if (!isRecording) return;
    
    try {
        const result = await stopRecording();
        
        console.log(`Запись завершена: ${result.durationMs}мс, файл: ${result.filePath}`);
        
        // Для мобильных платформ просто убираем префикс file://
        // На iOS/Android путь приходит в формате "file:///path/to/file"
        // readFile ожидает "/path/to/file"
        let cleanPath = result.filePath;
        if (cleanPath.startsWith('file://')) {
        cleanPath = cleanPath.replace('file://', '');
        }
        
        // Читаем файл с диска
        const fileData = await readFile(cleanPath);
        
        // Создаем Blob
        const audioBlob = new Blob([fileData], { type: 'audio/wav' });
        
        // Передаем родителю
        onRecordingComplete?.(audioBlob);
        
        setIsRecording(false);
        onRecordingStateChange?.(false);
        recordingFilePathRef.current = null;
        
    } catch (err) {
      console.error('Ошибка при остановке записи:', err);
      
      if (err instanceof Error) {
        alert(`Не удалось завершить запись: ${err.message}`);
      } else {
        alert('Не удалось завершить запись. Попробуйте еще раз.');
      }
      
      setIsRecording(false);
      onRecordingStateChange?.(false);
      recordingFilePathRef.current = null;
    }
  };

  // =============================================
  // Рендеринг кнопки
  // =============================================
  return (
    <button
      type="button"
      // ✅ исправлено: если идет запись → останавливаем, если нет → начинаем
      onClick={isRecording ? handleStopRecording : handleStartRecording}
      disabled={disabled}
      className={`p-3 rounded-lg transition-colors ${
        isRecording 
          ? 'bg-red-500 text-white animate-pulse'   // режим записи: красная, пульсирует
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'  // обычный режим: серая, при наведении темнеет
      } disabled:opacity-50 disabled:cursor-not-allowed`}
      title={isRecording ? 'Остановить запись' : 'Записать голос'}
    >
      {/* Иконка: при записи - stop, в обычном режиме - микрофон */}
      <i className={`fas fa-${isRecording ? 'stop' : 'microphone'} text-xl`}></i>
    </button>
  );
};

export default VoiceButton;