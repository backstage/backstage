import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-CRjrwID-.js";import{M as j}from"./MenuBook-CQO-2arO.js";import{S as u}from"./SearchType-CBuGPfTt.js";import{s as g,M as P}from"./api-D1cia3Ig.js";import{S as R}from"./SearchContext-BT3DcX6b.js";import{S as m}from"./Grid-Dmk3TjEu.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-CagL4f0U.js";import"./useAsync-DkmWHLEt.js";import"./useMountedState-pbVqDaLp.js";import"./translation-FXFCigLb.js";import"./Box-9Fv7TauT.js";import"./styled-DvfUB9w5.js";import"./AccordionDetails-2pjUDwVs.js";import"./index-B9sM2jn7.js";import"./Collapse-xOmTeuIM.js";import"./List-CCGJPhUc.js";import"./ListContext-BgW5enBU.js";import"./Separator-DNzgvLAm.js";import"./Separator-DkNgLydm.js";import"./utils-DmQ-QJ-d.js";import"./useObjectRef-DbrC0llN.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./CollectionBuilder-B0lg1k_0.js";import"./Hidden-6xcQ2Fas.js";import"./ListItem-B7Ne2lEC.js";import"./ListItemIcon-vyliAKp5.js";import"./ListItemText-CkfHmbXU.js";import"./makeStyles-BFJc3IGj.js";import"./Tabs-CD353rRE.js";import"./KeyboardArrowRight-DaqGyevq.js";import"./FormLabel-BPtbGOK8.js";import"./formControlState-B-zFEIIL.js";import"./InputLabel-BpAcDQV3.js";import"./Select-BeGkRdUu.js";import"./Popover-CTjBJDxw.js";import"./Modal-BpxxqVzz.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-B66D2ry6.js";import"./MenuItem-DgpUFdXz.js";import"./Checkbox-fF0wtIF6.js";import"./SwitchBase-CW06qFoL.js";import"./Chip-ClBznbEY.js";import"./useAnalytics-BwG52NMh.js";import"./lodash-CvF2oDok.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
