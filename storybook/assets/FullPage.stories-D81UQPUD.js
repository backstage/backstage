import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-Xqj5exDl.js";import{T as y}from"./TestRouter-BL22oMnL.js";import{P as l}from"./PluginHeader-pZ9ZHZGz.js";import{C as p}from"./Container-DrnVgiVG.js";import{T as t}from"./Text-ZNWfQaZz.js";import{B as j}from"./BUIProvider-DKvu_SuR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DVwbtEVk.js";import"./index-Emym6ZCg.js";import"./utils-aMtN-DCR.js";import"./useObjectRef-Bhc-SuuZ.js";import"./useCollection-D0Jb9bsL.js";import"./useFocusRing-Cvkhu5_n.js";import"./Hidden-Rzz-Q1wq.js";import"./keyboard-DH3GCBV_.js";import"./getMetaValue-ymXTSrnr.js";import"./FocusScope-1nJdMTBh.js";import"./useEvent-BxtZrWBg.js";import"./I18nProvider-DHf_0bRa.js";import"./usePress-ekQIpkPe.js";import"./textSelection-BqDlJln0.js";import"./useControlledState-GUtw7vz7.js";import"./Link--k_7q8qu.js";import"./useLink-Cm8J_UKz.js";import"./useHover-Dd2UVNmq.js";import"./useLocalizedStringFormatter-DIEvXaPr.js";import"./Button-BHNIYcYh.js";import"./Label-C-tcBRit.js";import"./useLabel-sgdGvkTj.js";import"./useLabels-Cewbn2iM.js";import"./number-DRbb1YGk.js";import"./useButton-CBdXi3VR.js";import"./Menu-Bmgg-STE.js";import"./Autocomplete-BmwSGCcT.js";import"./useLoadMoreSentinel-Ic3xZzl6.js";import"./Input-uoXY3mGi.js";import"./ListBox-C4YizFOy.js";import"./SelectionIndicator-Bokj2zR7.js";import"./Text-CwgddkcI.js";import"./useListState-CH8KkHSB.js";import"./Dialog-DhC0jHzB.js";import"./Heading-BiUglefO.js";import"./useOverlayTriggerState-Ros1DVS5.js";import"./VisuallyHidden-CDHhHOGx.js";import"./animation-C-MYs_Sl.js";import"./SearchField-C1X7cwYf.js";import"./FieldError-DX9Ep3Hk.js";import"./Form-C9ttHEA-.js";import"./useFormValidation-HoBlKYJx.js";import"./useTextField-05JqLQEY.js";import"./useField-B3QpaPWr.js";import"./useFormReset-BBTjbgLY.js";import"./Virtualizer-8QoT1pzk.js";import"./useFilter-C9q96kgN.js";import"./getNodeText-C04XaeC3.js";import"./BUIRoutingProvider-ZfLLOqYX.js";import"./Link-Bwb-HjwB.js";import"./Tooltip-B5k80kIv.js";import"./useTooltipTriggerState-NI4cQ-6o.js";import"./VisuallyHidden-CN483zjd.js";import"./Tabs-C1W9xEdB.js";import"./useHasTabbableChild-wxkDpd3B.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
