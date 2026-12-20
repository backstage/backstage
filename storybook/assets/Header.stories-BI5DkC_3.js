import{j as e}from"./iframe-wOQ48tvl.js";import{H as o}from"./Header-JVJFBZTj.js";import{P as p}from"./Page-hipzduVc.js";import{H as r}from"./HeaderLabel-BvZcgqvF.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CNd06yqh.js";import"./Box-CVdVL-Lf.js";import"./styled-3QvkomJy.js";import"./Grid-BJdWZwH0.js";import"./makeStyles-B7eErhJf.js";import"./Breadcrumbs-DfiN0Uv2.js";import"./index-B9sM2jn7.js";import"./Popover-Bhe7QXE1.js";import"./Modal-Bob68Z4W.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CawPsB7z.js";import"./List-CwcmxN3u.js";import"./ListContext-CLpcAUcu.js";import"./ListItem-DTp-36bR.js";import"./Link-DhqErVGE.js";import"./index-oMz7W1BC.js";import"./lodash-CYjOpXtz.js";import"./useApp-BOCE9ydC.js";import"./index-BQPcki5D.js";import"./useAnalytics-CBz6ZGmL.js";import"./Page-CQFPvBGE.js";import"./useMediaQuery-DNFFIKcb.js";import"./Tooltip-CfVvWnqi.js";import"./Popper-CKqDyIjE.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
