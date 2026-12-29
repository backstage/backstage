import{j as e}from"./iframe-DFggDLQ0.js";import{H as o}from"./Header-a6ZrriCN.js";import{P as p}from"./Page-PjKAURYD.js";import{H as r}from"./HeaderLabel-Dvs_dUcu.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CwAP0F3o.js";import"./Box-Dy7bpnW8.js";import"./styled-DnyVBEdI.js";import"./Grid-D6g8TUk8.js";import"./makeStyles-B3B_UzSr.js";import"./Breadcrumbs-CBVnZ8Cz.js";import"./index-B9sM2jn7.js";import"./Popover-5uYKgDaZ.js";import"./Modal-DLyuZpiE.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-SGWW_N7q.js";import"./List-CvgGnR9H.js";import"./ListContext-DNiX80zx.js";import"./ListItem-CelnymNa.js";import"./Link-DIMVRPlg.js";import"./index-6b55QQco.js";import"./lodash-CFW3AhC0.js";import"./useApp-CEsrOti5.js";import"./index-CXPztUnl.js";import"./useAnalytics-M_plqdMz.js";import"./Page-frJBNkLT.js";import"./useMediaQuery-DvckwSXm.js";import"./Tooltip-f8BydLr7.js";import"./Popper-br-f3FeM.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
