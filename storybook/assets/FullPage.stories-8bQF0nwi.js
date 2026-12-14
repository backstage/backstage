import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CkqJZGvY.js";import{T as y}from"./TestRouter--Cu3LOAJ.js";import{P as l}from"./PluginHeader-Rc1IWDgd.js";import{C as p}from"./Container-dLEwq_yZ.js";import{T as t}from"./Text-DH3jcZ29.js";import{B as j}from"./BUIProvider-CtbIsTM_.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Du8qmEem.js";import"./index-FsecefJZ.js";import"./utils-DsH8sGvN.js";import"./useObjectRef-CMKNLBoL.js";import"./useCollection-CHyKauiQ.js";import"./useFocusRing-COlkqzqE.js";import"./Hidden-QgXhmrcT.js";import"./keyboard-Dt_arOxy.js";import"./getMetaValue-D9X3JnCC.js";import"./FocusScope-DIFglTld.js";import"./useEvent-DGa4sAUp.js";import"./I18nProvider-Blwe62IV.js";import"./usePress-XtvZkc-t.js";import"./textSelection-DngYF2qq.js";import"./useControlledState-D_trVoOQ.js";import"./Link-C1MDy5zK.js";import"./useLink-BIRDoEh0.js";import"./useHover-DOe1KWLZ.js";import"./useLocalizedStringFormatter-C0dTqPlX.js";import"./Button-CElmwNXe.js";import"./Label-CbgCh6zL.js";import"./useLabel-D72IU8Oa.js";import"./useLabels-UsdVi2gA.js";import"./number-CPKoIq1q.js";import"./useButton-D06NGhRx.js";import"./Menu-BlAjZZ5-.js";import"./Autocomplete-BquPgDWq.js";import"./useLoadMoreSentinel-KIYahfUB.js";import"./Input-BHoMS8C-.js";import"./ListBox-f2YbLD2r.js";import"./SelectionIndicator-DReV61mm.js";import"./Text-CAgj7O54.js";import"./useListState-C_gecFK1.js";import"./Dialog-DMg22jua.js";import"./Heading-mbqRxrmc.js";import"./useOverlayTriggerState-3pawF-pw.js";import"./VisuallyHidden-gzXiAByH.js";import"./animation-QU6G0sI5.js";import"./SearchField-To6lfQGn.js";import"./FieldError-BeeGi-xm.js";import"./Form-DIPDVxv4.js";import"./useFormValidation-CZI4Zeaj.js";import"./useTextField-BbtpqsYx.js";import"./useField-BkDcI3Kh.js";import"./useFormReset-D-JohH6R.js";import"./Virtualizer-F3EUPx4k.js";import"./useFilter-Bpu_X54B.js";import"./getNodeText-LHDFKQOx.js";import"./BUIRoutingProvider-C7PJHiGT.js";import"./Link-WD6akREM.js";import"./Tooltip-CH2hukdY.js";import"./useTooltipTriggerState-BlLcKhxy.js";import"./VisuallyHidden-BZp6b383.js";import"./Tabs-BMtGE2Ib.js";import"./useHasTabbableChild-Dcge2dJy.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
